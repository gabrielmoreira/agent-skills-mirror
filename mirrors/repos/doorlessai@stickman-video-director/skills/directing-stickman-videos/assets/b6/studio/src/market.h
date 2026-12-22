// A pair of apprentices next to the stall, behind the action on the cloth.
// Follow the carrot, the pony, the snag and the bill, with a slight reaction delay.
void witnesses(){
 F t=timeS;
 bool market=t<4.41||(t>=6.23&&t<7.22)||(t>=20.46&&t<22.27)||(t>=23.84&&t<25.39)||t>=27.75;
 if(!market||t<1.39f)return;
 V u=horizon(),n=cr(u,Z);
 for(int j=0;j<2;j++){
  F s=t-(j?.117f:0.f);
  auto ease=[&](F a,F b){return sm(a,b,s);};
  auto peak=[&](F a,F b,F c){return ease(a,b)*(1-ease(b,c));};
  F laugh=peak(2.371,2.685,3.49)+peak(3.49,3.74,4.476)+peak(31.68,32.053,33.75);
  F hope=peak(1.5,2.12,2.535)+peak(20.54,21.73,22.31)+peak(27.864,29.206,30.214);
  F peek=peak(6.19,6.61,7.64)+peak(23.533,24.082,25.612);
  F surprise=peak(2.14,2.332,2.63)+peak(21.91,22.105,22.691)+peak(31.1,31.54,31.94);
  F look=-.68f+1.46f*ease(.432,1.113)-1.489f*ease(4.09,5.433)+1.5f*ease(19.93,20.88)-1.62f*ease(22.01,23.1)+.816f*ease(28.039,29.728)-.52f*ease(30.98,31.412);
  look=j?-.874f+.578f*ease(2.27,2.62)-.481f*ease(5.44,5.96):.783f-.173f*peek-.38f*ease(27.91,28.55);
  F jump=j?.123f*peak(2.23,2.396,2.632)+.236f*peak(29.024,29.271,29.484)+.173f*peak(31.594,31.78,32.003):0;
  V foot=j?V{12.694f+1.67f*(1-sm(4.42f,5.f,t))+4.95f*sm(19.f,20.f,t)*(1-sm(22.7f,23.6f,t)),4.671f,.076f+jump}:V{-2.879f+.667f*(1-sm(4.42f,5.f,t)),4.11f,.076f+jump};
  F scale=j?2.405:2.375,side=j?-1:1;
  F tilt=side*(.021f+hope*.194-.233f*surprise)+.159*look*peek+.066*sinf(24*s)*laugh-.054;
  F bend=.033*hope+.063*peek+.072*laugh*(.63+.37*sinf(22*s));
  string expression=s<.65?"doubt":laugh>.38?"laugh":surprise>.43?"gasp":hope>.45?"strain":peek>.33?"doubt":s>23&&s<31?"smile":s<2.5?"smile":"flat";
  F shutEyes=shut(s,1.294,.061)+shut(s,21.36,.081)+shut(s,30.371,.082);
  F point=j?-.49f*hope-.337f*laugh:.358f*hope+.449f*laugh;
  auto hand=[&](F dir){
    F moving=dir==side?1:0;
    F r=.234+.16*hope+.074*peek+.069*laugh;
    F h=.75+.168*peek+.38*hope+.425*surprise+(.457+.071*sin(24*s))*laugh;
    return foot+scale*(u*(r*dir+point*moving*.24)+Z*(h+.047*sin(s*6.57)*hope-bend)+n*(.071+.135*moving*laugh));
  };
  hero(j?"edd":"ivy",expression,foot,scale,tilt,bend,.012,hand(-1),hand(1),-.081*look+.156*laugh+.087*surprise,0,side,look,.133f+.666f*peek+.183f*hope,0,shutEyes);
 }
}
