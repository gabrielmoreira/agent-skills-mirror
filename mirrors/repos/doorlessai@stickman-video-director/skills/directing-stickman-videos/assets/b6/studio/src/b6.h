// Declarative shot API. Only the sample paths use the original story clocks.
PUB void startShot(float t,int set,float aspect,float* v){
 verts.clear(); seed=143; timeS=t;
 V target{v[0],v[1],v[2]}, offset{cosf(v[5])*sinf(v[4]),-cosf(v[5])*cosf(v[4]),sinf(v[5])};
 lens(target,target+offset*v[3],v[6],v[7],v[8],v[9],v[10],v[11]);
 cam.up.w=cam.rt.w*aspect;
 cam.ctl.y=set==2?2:set==3?0:1;
 if(set==1)field();
 else if(set==2){
   cam.eye.w=1; ocean(t);
   V L=norm({1.057f,-.496f,1.f}),R=norm(cr(L,Z));
   cam.light=vec(L,0);cam.lr=vec(R*(1/v[11]),0);cam.lu=vec(cr(R,L)*(1/v[11]),0);
 }else if(set==3){
   timeS=v[8]<.4f?24:6;cam.eye.w=timeS;skybox();highStreet();timeS=t;
 }else skybox();
}
PUB void castShot(int role,const char* face,float* p){
 static const char* names[]={"fay","kit","bruno","edd","ivy"};
 if(role<0||role>4)return;
 freePose=true;freeBlink=p[16];
 hero(names[role],face,{p[0],p[1],p[2]},p[3],p[4],p[5],p[6],{p[7],p[8],p[9]},{p[10],p[11],p[12]},p[13],p[14],p[15],p[17],p[18],0,p[16]);
 freePose=false;
}
PUB void shapeShot(int shape,int color,int kind,float* v){
 V p{v[0],v[1],v[2]},s{v[3],v[4],v[5]},q{v[6],v[7],v[8]};
 Mat m{color,kind}; F a=v[9],b=v[10]; V u{cosf(a),sinf(a),0},side=cr(Z,u),axis=Z*cosf(b)+u*sinf(b);
 switch(shape){
 case 0:box(p,s,m,cr(side,axis),side,axis);break;
 case 1:ball(p,s,m);break;
 case 2:cyl(p,q,s.x,s.y,m);break;
 case 3:line(p,q,s.x,m);break;
 case 4:cottage(p,s.x,color);break;
 case 5:lighthouse(timeS);break;
 case 6:bow(p,{v[11],v[12],v[13]},q,s.x,m);break;
 case 7:pebble(p,s,m);break;
 case 8:tri(p,q,{v[11],v[12],v[13]},m);break;
 }
}
PUB int finishShot(){return int(verts.size());}
