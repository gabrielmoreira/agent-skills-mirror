// Variable pressure stroke. Transport the pen frame along the curve so that
// the outline cannot flip when a limb rotates through vertical.
void penJoint(V a,V j,V b,F r,Mat m,V sweep,F bend,F accent=0){
 V P[19];F rad[19];
 V outward=norm(sweep);
 F ab=len(a-j),bc=len(b-j);
 if(min(ab,bc)<r*.6f){line(a,b,r,m);return;}
 V L=lerp(j,a,.18f),R=lerp(j,b,.18f);
 V e=norm(j-a),g=norm(b-j);
 auto bowAway=[&](V dir){return outward-dir*dot(dir,outward);};
 V first=lerp(a,L,.54f)+bowAway(e)*(ab*bend*.108f);
 V last=lerp(R,b,.45f)+bowAway(g)*(bc*bend*.127f);
 auto quadPos=[](V A,V B,V C,F f){return lerp(lerp(A,B,f),lerp(B,C,f),f);};
 for(int i=0;i<19;i++){
  if(i<8){
    F s=i/7.f;P[i]=quadPos(a,first,L,s);rad[i]=r*(1.053f-.126f*s+.108f*sinf(piA*s));
  }else if(i<12){
    F s=(i-7)/4.f;P[i]=quadPos(L,j,R,s);rad[i]=r*(.927f+.082f*s+.043f*sinf(piA*s));
  }else{
    F s=(i-11)/7.f;P[i]=quadPos(R,last,b,s);rad[i]=r*(1.009f-.135f*s+.105f*sinf(piA*s));
  }
 }
 // The local arc index, not elapsed time, carries the varying line weight.
 for(int i=1;i<18;i++){
    F t=i/18.f;
    // Vary pen pressure in the limb's own coordinate frame. Keep both
    // endpoints where the planted foot and palm contacts were solved.
    if(accent!=0){
      F f=sinf(piA*t),a=accent>0?1.f:-1.f;
      F rhythm=.132f*sinf(4.68f*piA*t+.91f*accent)+.073f*sinf(8.13f*piA*t+.314f*a);
      rad[i]*=1.f+f*(rhythm+.082f)-.089f*t*t;
      P[i]=P[i]+outward*(f*r*(.28f*sinf(piA*t*3.1f+.68f*accent)+.112f*sinf(7.2f*piA*t+1.28f*a)));
    }
    rad[i]*=1.f+sinf(piA*t)*(.099f*sinf(t*2*piA+2.11f*bend)+.037f*sinf(t*7*piA+3.02f*bend)-.055f);
 }
 constexpr int N=10;
 V basis{},pos[2][N],n[2][N];
 for(int i=0;i<=18;i++){
  V d=norm(P[min(18,i+1)]-P[max(0,i-1)]);
  V proj=basis-d*dot(basis,d);
  basis=norm(dot(proj,proj)<.001f?cr(d,fabsf(d.z)>.93f?X:Z):proj);
  V other=cr(basis,d);int v=i&1,u=1-v;
  for(int k=0;k<N;k++){
    F t=k*(2.f*piA/N);V h=basis*cosf(t)+other*sinf(t);
    n[v][k]=h;pos[v][k]=P[i]+h*rad[i];
  }
  if(i)for(int k=0;k<N;k++){
   int l=(k+1)%N;
   tri(pos[u][k],pos[v][k],pos[v][l],m,n[u][k],n[v][k],n[v][l]);
   tri(pos[u][k],pos[v][l],pos[u][l],m,n[u][k],n[v][l],n[u][l]);
  }
 }
 orb(a,r*1.05f,m);
}
