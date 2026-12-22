// The bib, buttons and belt buckle follow the rib cage and pelvis independently.
// A ring of vertices per height, with the ink silhouette evaluated in the fragment shader.
void tailored(const string &who,V hip,V neck,V axis,V front,F size,F yaw,F belt){
 const int rings=15,res=44;
 const F profile[rings]={0,.49,.83,.963,1.0,.993,.977,.947,.9,.844,.79,.706,.64,.46,0};
 const F loc[rings]={0,.014,.052,.099,.16,.23,.34,.46,.58,.7,.79,.868,.933,.974,1};
 int k=100+tex.at("cast_"+who+"wrap");
 V up=norm(neck-hip);
 auto vertex=[&](int i,int j){
    F h=loc[j],q=i/F(res);
    F r=size*(who=="bruno"?.276f:.233f);
    F turn=belt+(yaw-belt)*sm(.16,.92,h);
    V x=axis*cosf(turn)-front*sinf(turn),n=front*cosf(turn)+axis*sinf(turn);
    F b=(q-.5f)*2*piA;
    F f=who=="bruno"?.83f:.757f;
    F slope=(profile[max(0,j-1)]-profile[min(rings-1,j+1)])/(loc[min(rings-1,j+1)]-loc[max(0,j-1)])*.294;
    V c=lerp(hip,neck,h*1.127f-.084f)-front*(size*.102);
    V dir=x*sinf(b)+n*(cosf(b)*f);
    F tuck=1.f+.017f*sinf(19.7f*h+1.51f*sinf(b))+.012f*cosf(32.f*h-2*b);
    V at=c+dir*(r*profile[j]*tuck);
    V normal=norm(x*sinf(b)+n*(cosf(b)/f)+up*slope);
    verts.push_back({at,normal,0xa3ffffff,k,q,1-h});
 };
 for(int j=0;j<rings-1;j++)for(int i=0;i<res;i++){
    vertex(i,j);vertex(i+1,j);vertex(i+1,j+1);
    vertex(i+1,j+1);vertex(i,j+1);vertex(i,j);
 }
}
