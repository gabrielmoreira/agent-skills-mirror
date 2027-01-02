// Offline moving-boundary FLIP, used only by flume.py. No host state.
// Positions are in cells, velocities are in cells per second. Cell centres
// are (i + 1/2, j + 1/2, k + 1/2). Each cell owns its low three MAC faces.
#include <algorithm>
#include <array>
#include <cmath>
#include <vector>

namespace {
using std::min;
using std::max;
using Triple = std::array<int, 3>;
using V = std::array<float, 3>;

float dot(const V &a, const V &b) {
    return a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
}
V operator+(const V &a, const V &b) {
    return {a[0]+b[0], a[1]+b[1], a[2]+b[2]};
}
V operator-(const V &a, const V &b) {
    return {a[0]-b[0], a[1]-b[1], a[2]-b[2]};
}
V operator*(float s, const V &a) {
    return {s*a[0], s*a[1], s*a[2]};
}

struct Node {
    float distance = 4;
    V velocity{};
};

struct Face {
    float water = 0, mass = 0, old = 0;
    float open = 1, obstacle = 0;
    float flux() const { return open*water + (1-open)*obstacle; }
};

struct Cell {
    Face low[3];
    int row = 0;
    int count = 0;
    bool closed = false;
};

// Exact visible area on a linearly interpolated triangle. The cut is
// continuous even as a corner crosses zero. Symmetrise both diagonals.
float triangle(float a, float b, float c) {
    if (a>b) std::swap(a,b);
    if (b>c) std::swap(b,c);
    if (a>b) std::swap(a,b);
    if (a>=0) return 1;
    if (c<=0) return 0;
    if (b>0) return 1 - (a/(a-b))*(a/(a-c));
    return (c/(c-a))*(c/(c-b));
}
float area(float a, float b, float c, float d) {
    if (min(min(a,b), min(c,d))>=0) return 1;
    if (max(max(a,b), max(c,d))<=0) return 0;
    return .25f*(triangle(a,b,c)+triangle(b,c,d)+triangle(c,d,a)+triangle(d,a,b));
}

// Sparse seven-point pressure matrix. Index zero is prescribed zero
// pressure, including the free surface. The two triangular solves use
// IC(0) with the original stencil. All obstacles are kinematic.
struct Row {
    int cell = 0;
    bool contact = false, dry = false;
    double rhs = 0;
    int column[6]{};
    double off[6]{};
    double diagonal = 0, inverse = 0;
    double value = 0, residual = 0;
    double q = 0, p = 0, z = 0;
    double neighbours(const std::vector<Row>& a) const {
        return off[0]*a[column[0]].p + off[1]*a[column[1]].p + off[2]*a[column[2]].p +
               off[3]*a[column[3]].p + off[4]*a[column[4]].p + off[5]*a[column[5]].p;
    }
};

struct Flume {
    Triple n, stride;
    std::vector<Cell> cells;
    std::vector<Node> nodes;
    std::vector<Row> rows;
    int index(int i, int j, int k) const { return i+j*stride[1]+k*stride[2]; }
    Flume(int x, int y, int z)
        : n{x,y,z}, stride{1,x+1,(x+1)*(y+1)},
          cells((x+1)*(y+1)*(z+1)), nodes(cells.size()) {
        rows.reserve(cells.size()/3);
    }

    // Sample a union of moving balls. Dilating balls add radial velocity.
    // The material velocity on the covered fraction of a face is carried
    // separately from the free flow through its aperture.
    void shape(const float* a, const float* b, int count, float dt) {
        std::fill(nodes.begin(), nodes.end(), Node{});
        for (int id=0; id<count; ++id, a+=4, b+=4) {
            V centre{b[0],b[1],b[2]};
            V speed{(b[0]-a[0])/dt, (b[1]-a[1])/dt, (b[2]-a[2])/dt};
            float r=b[3], growth=(b[3]-a[3])/dt;
            Triple low, high;
            for (int d=0; d<3; ++d) {
                low[d]=max(0,int(std::floor(centre[d]-r-2)));
                high[d]=min(n[d],int(std::ceil(centre[d]+r+2)));
            }
            for (int k=low[2]; k<=high[2]; ++k)
            for (int j=low[1]; j<=high[1]; ++j)
            for (int i=low[0]; i<=high[0]; ++i) {
                V v{i-centre[0],j-centre[1],k-centre[2]};
                float length=std::sqrt(dot(v,v));
                Node& node=nodes[index(i,j,k)];
                if (length-r < node.distance) {
                    node.distance=length-r;
                    node.velocity=speed+(growth/max(1e-6f,length))*v;
                }
            }
        }
        // Padding cells are outside the flume on its three high sides.
        for (int k=0; k<=n[2]; ++k)
        for (int j=0; j<=n[1]; ++j)
        for (int i=0; i<=n[0]; ++i) {
            int id=index(i,j,k);
            Cell& c=cells[id];
            if (i==n[0] || j==n[1] || k==n[2]) {
                c.closed=true;
                for (auto& f:c.low) f.open=0;
                continue;
            }
            Triple xyz{i,j,k};
            if (nodes[id].distance>2) {
                if (!i) c.low[0].open=0;
                if (!j) c.low[1].open=0;
                if (!k) c.low[2].open=0;
                continue;
            }
            float distance=0;
            for (int t=0; t<8; ++t)
                distance+=nodes[id+(t&1)+((t>>1)&1)*stride[1]+(t>>2)*stride[2]].distance;
            c.closed=(distance<-.8f);
            for (int d=0; d<3; ++d) {
                Face& f=c.low[d];
                if (!xyz[d]) { f.open=0; continue; }
                int e=stride[(d+1)%3], h=stride[(d+2)%3];
                const Node &w=nodes[id], &x=nodes[id+e], &y=nodes[id+h], &z=nodes[id+e+h];
                f.open=area(w.distance,x.distance,y.distance,z.distance);
                if (c.closed || cells[id-stride[d]].closed) f.open=0;
                if (f.open<1) {
                    float sum=0;
                    for (auto u:{&w,&x,&y,&z}) {
                        float weight=max(0.f,.5f-u->distance);
                        f.obstacle+=weight*u->velocity[d];
                        sum+=weight;
                    }
                    f.obstacle/=max(sum,1.e-6f);
                }
            }
        }
    }

    // A one-sided stencil at each wall retains unit weight. All eight
    // indices are in bounds, including the zero-weight upper neighbour.
    template<class Call>
    void stencil(const V& point, int d, Call visit) const {
        int base=0;
        V a{};
        for (int v=0; v<3; ++v) {
            float s=max(0.f,min(float(n[v]-(d!=v)),point[v]-(v==d?0.f:.5f)));
            int left=min(int(s),n[v]-1);
            a[v]=s-left;
            base+=left*stride[v];
        }
        for (int k=0; k<2; ++k)
        for (int j=0; j<2; ++j) {
            int lo=base+j*stride[1]+k*stride[2];
            float w=(j?a[1]:1-a[1])*(k?a[2]:1-a[2]);
            visit(lo,  w*(1-a[0]));
            visit(lo+1,w*a[0]);
        }
    }

    void transfer(const float* points, int count, float kick, int minimum) {
        for (int i=0; i<count; ++i,points+=6) {
            V at{points[0],points[1],points[2]};
            ++cells[index(int(at[0]),int(at[1]),int(at[2]))].count;
            for (int d=0; d<3; ++d)
                stencil(at,d,[&](int k, float w) {
                    Face& f=cells[k].low[d];
                    f.water+=w*points[d+3];
                    f.mass+=w;
                });
        }
        rows.clear();
        rows.emplace_back();
        for (int id=0; id<int(cells.size()); ++id) {
            Cell& c=cells[id];
            if (c.count>=minimum && !c.closed) {
                c.row=int(rows.size());
                rows.emplace_back();
                rows.back().cell=id;
            }
            for (auto& f:c.low) {
                f.old=f.water=(f.mass>1e-7f ? f.water/f.mass : 0);
            }
            c.low[2].water-=kick;
        }
    }

    double assemble() {
        double power=0;
        for (size_t t=1; t<rows.size(); ++t) {
            Row& row=rows[t];
            int i=row.cell;
            for (int d=0; d<3; ++d) {
                int s=stride[d];
                Face& left=cells[i].low[d];
                Face& right=cells[i+s].low[d];
                row.residual+=left.flux()-right.flux();
                if (left.open<1 || right.open<1) row.contact=true;
                row.diagonal+=left.open+right.open;
                if (left.open>0 && i>=s) {
                    row.column[d]=cells[i-s].row;
                    row.off[d]=left.open;
                }
                row.column[d+3]=cells[i+s].row;
                row.off[d+3]=right.open;
            }
            // Isolated pressure samples enclosed in the obstacle have
            // no free flux to update. Regularise tiny separated pockets.
            if (row.diagonal<1.e-4) row.residual=0;
            row.rhs=row.residual;
            row.diagonal+=1.e-7;
            double m=row.diagonal;
            for (int d=0; d<3; ++d) m-=row.off[d]*row.off[d]*rows[row.column[d]].inverse;
            row.inverse=1./max(.25*row.diagonal,m);
            power+=row.residual*row.residual;
        }
        return power;
    }
    double precondition() {
        for (size_t t=1; t<rows.size(); ++t) {
            Row& r=rows[t];
            if (r.dry) { r.z=0; continue; }
            double v=r.residual;
            for (int d=0; d<3; ++d) v+=r.off[d]*rows[r.column[d]].z;
            r.z=r.inverse*v;
        }
        double result=0;
        for (size_t t=rows.size()-1; t; --t) {
            Row& r=rows[t];
            if (r.dry) continue;
            double v=0;
            for (int d=3; d<6; ++d) v+=r.off[d]*rows[r.column[d]].z;
            r.z+=r.inverse*v;
            result+=r.z*r.residual;
        }
        return result;
    }

    // A perfectly separating boundary cannot pull on the liquid. Let a
    // gap open wherever that would require negative contact pressure.
    // Reclassify on the sign of a local projected Jacobi step. Holding
    // a dry variable at zero leaves a symmetric reduced Poisson system.
    bool release(double& error) {
        bool changed=false;
        for (auto& r:rows) {
            if (r.contact) {
                bool dry=r.diagonal*r.value+r.residual<0;
                if (dry!=r.dry) {
                    changed=true;
                    r.dry=dry;
                    if (dry) r.value=0;
                }
            }
        }
        if (!changed) return false;
        for (auto& r:rows) r.p=r.value;
        error=0;
        for (auto& r:rows) {
            r.residual=r.rhs-(r.diagonal*r.p-r.neighbours(rows));
            if (!r.dry) error+=r.residual*r.residual;
        }
        return true;
    }

    double solve(int steps, double tolerance, double* info) {
        double power=assemble();
        double error=power;
        double old=0;
        int it=0;
        const double target=tolerance*tolerance*power;
        for (; it<steps; ++it) {
            if (it>0 && (it%8==0 || error<=target) && release(error)) old=0;
            if (error<=target) break;
            double rz=precondition();
            double beta=old>0 ? rz/old : 0;
            old=rz;
            for (auto& r:rows) r.p=r.z+beta*r.p;
            double norm=0;
            for (auto& r:rows) {
                r.q=r.diagonal*r.p-r.neighbours(rows);
                norm+=r.p*r.q;
            }
            if (!(norm>0)) break;
            double step=rz/norm;
            error=0;
            for (auto& r:rows) {
                r.value+=step*r.p;
                r.residual-=step*r.q;
                if (!r.dry) error+=r.residual*r.residual;
            }
        }
        for (auto& r:rows) {
            if (!r.contact) continue;
            if (r.dry) error+=std::pow(max(0.,r.residual),2);
            else if (r.value<0) error+=std::pow(r.diagonal*r.value,2);
        }
        info[0]=double(it);
        info[1]=power>0 ? std::sqrt(error/power) : 0;
        info[2]=double(rows.size()-1);
        for (size_t t=1; t<rows.size(); ++t) {
            Row& r=rows[t];
            int i=r.cell;
            for (int d=0; d<3; ++d) {
                Face& left=cells[i].low[d];
                if (left.open>0) left.water+=float(rows[r.column[d]].value-r.value);
                Face& right=cells[i+stride[d]].low[d];
                if (right.open>0 && !r.column[d+3]) right.water+=float(r.value);
            }
        }
        return error;
    }

    // Push markers out of a moving wall in the normal direction, then
    // damp slip. The gradient differentiates the interpolated distance.
    void contact(V& at, V& speed, float friction) const {
        for (int attempt=0; attempt<3; ++attempt) {
            for (int d=0; d<3; ++d) {
                if (at[d]<.002f) { at[d]=.002f; speed[d]=max(0.f,speed[d]); }
                if (at[d]>n[d]-.002f) { at[d]=n[d]-.002f; speed[d]=min(0.f,speed[d]); }
            }
            if (attempt==2) break;
            int id=index(int(at[0]),int(at[1]),int(at[2]));
            if (nodes[id].distance>2) break;
            V a{at[0]-int(at[0]),at[1]-int(at[1]),at[2]-int(at[2])};
            V normal{}, wall{};
            float sd=0;
            for (int k=0; k<2; ++k)
            for (int j=0; j<2; ++j)
            for (int i=0; i<2; ++i) {
                const Node &m=nodes[id+index(i,j,k)];
                float x=i?a[0]:1-a[0], y=j?a[1]:1-a[1], z=k?a[2]:1-a[2];
                sd+=m.distance*x*y*z;
                wall=wall+(x*y*z)*m.velocity;
                normal[0]+=(i?1:-1)*y*z*m.distance;
                normal[1]+=(j?1:-1)*x*z*m.distance;
                normal[2]+=(k?1:-1)*x*y*m.distance;
            }
            if (sd>=.04f) break;
            float norm=std::sqrt(dot(normal,normal));
            if (norm<1.e-5f) break;
            normal=(1/norm)*normal;
            at=at+((.04f-sd)/max(.4f,norm))*normal;
            V relative=speed-wall;
            float approach=dot(relative,normal);
            if (approach<0) speed=wall+(1-friction)*(relative-approach*normal);
        }
    }

    bool advance(float* points, int count, float dt, float kick, float pic, float friction, double* info) {
        float maximum=0;
        for (int i=0; i<count; ++i,points+=6) {
            V at{points[0],points[1],points[2]}, speed{}, drift{};
            for (int d=0; d<3; ++d) {
                // Interpolate through the wet aperture only. Sampling the
                // wall velocity would stick the fluid to a retreating fin.
                float old=0, next=0, sum=0;
                stencil(at,d,[&](int k, float w) {
                    const Face& f=cells[k].low[d];
                    w*=f.open;
                    next+=w*f.water;
                    old+=w*f.old;
                    sum+=w;
                });
                if (sum<1.e-4f) {
                    old=points[d+3];
                    next=old-(d==2?kick:0);
                } else {
                    next/=sum;
                    old/=sum;
                }
                drift[d]=next;
                speed[d]=next+(1-pic)*(points[d+3]-old);
            }
            float step=std::sqrt(dot(drift,drift))*dt;
            if (!std::isfinite(step) || !std::isfinite(dot(speed,speed))) return false;
            maximum=max(maximum,step);
            at=at+dt*drift;
            contact(at,speed,friction);
            for (int d=0; d<3; ++d) {
                points[d]=at[d];
                points[d+3]=speed[d];
            }
        }
        info[3]=maximum;
        return true;
    }
};
} // namespace

extern "C" {
void* flume_new(int x, int y, int z) {
    try { return new Flume(x,y,z); } catch (...) { return nullptr; }
}
void flume_delete(void* object) { delete static_cast<Flume*>(object); }
int flume_step(void* object, float* points, int count, const float* a, const float* b,
               int shapes, float dt, float gravity, float pic, float friction, int minimum,
               int iterations, double tolerance, double* info) {
    try {
        Flume &f=*static_cast<Flume*>(object);
        std::fill(f.cells.begin(),f.cells.end(),Cell{});
        f.shape(a,b,shapes,dt);
        f.transfer(points,count,gravity*dt,minimum);
        double error=f.solve(iterations,tolerance,info);
        if (!std::isfinite(error)) return 1;
        return f.advance(points,count,dt,gravity*dt,pic,friction,info) ? 0 : 1;
    } catch (...) { return 2; }
}
}
