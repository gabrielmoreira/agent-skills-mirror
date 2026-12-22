// Compacted ground passes through the existing gap between the two banks.
// Depth is measured downhill from the lever. See the corresponding earth
// pigment in air.wgsl. The same profile drives both planted borders.
F walkAxis(F r){return 1.87f+.397f*sinf(.736f*r-.787f)-.058f*r-.934f*sm(2.72f,5.88f,r);}
F walkRadius(F r){return .241f+.452f*sm(4.33f,1.76f,r)+1.426f*sm(1.53f,4.42f,r)+.093f*sinf(2.11f*r+.76f)+.051f*r+.207f*sm(2.96f,5.55f,r);}
F walkMargin(F x,F r){return fabsf(x-walkAxis(r))-walkRadius(r);}
void footpath(){
 unsigned save=seed;seed=448819;
 for(int side:{-1,1})for(int i=0;i<838;i++){
   F r=2.75f+7.11f*rnd();
   F w=walkRadius(r),margin=.033f+sq(rnd())*2.33f+.061f*sinf(9.52f*r+side);
   F x=walkAxis(r)+side*(w+margin);
   F clump=.55f*sinf(x*5.57f-3.13f*r)+.27f*cosf(x*2.19f+r*6.81f)+.18f*sinf(15.74f*r);
   F gust=.17f*sinf(3.35f*timeS+2.57f*x-1.19f*r)+.097f*cosf(4.02f*timeS-x-2*r);
   F h=sm(2.76f,3.34f,r)*(.139f+.364f*rnd())*(.995f+.302f*clump)*(.72f+.28f*sm(.02f,.44f,margin));
   if(h<.033f)continue;
   for(int j=0;j<8;j++){
     V a=V{x+.277f*(rnd()-.5f),-r+.16f*(rnd()-.5f),-.012f};
     F z=h*(.42f+.775f*rnd());
     F lean=gust+.32f*clump+1.341f*rnd()-.693f-.241f*side;
     V d=V{lean,.77f*rnd()-.36f,0}*z;
     V u=X*(.006f+.0152f*rnd())+Y*(.011f*(rnd()-.5f));
     V b=a+d*.211f+Z*(z*.633f),c=a+d*.544f+Z*(z*.886f),e=a+d+Z*z;
     int dark=clump>.19f?0x498638:0x276134;
     int mid=(i+j)%3?0x7ebe42:0x58a442;
     int lit=clump<-.18f?0x95cc41:0xc3df60;
     quad(a-u,a+u,b+u*.68f,b-u*.68f,{j%3?dark:mid,9});
     quad(b-u*.68f,b+u*.68f,c+u*.36f,c-u*.36f,{(i+j)%5?mid:lit,9});
     tri(c-u*.36f,c+u*.36f,e,{j%3?lit:mid,9});
     if(j==2&&i%7==3){
       V q=norm(e-c)*.076f;
       quad(e,e+q*.63f+X*.011f,e+q,e+q*.45f-X*.011f,{0xe3cf76,9});
     }
   }
 }
 seed=save;
}
