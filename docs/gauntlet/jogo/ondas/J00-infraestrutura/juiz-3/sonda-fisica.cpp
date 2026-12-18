#include <cmath>
#include <cstdio>
#include <string>
#include <vector>
#include "vehiclecraft/sim/drive-physics.hpp"
#include "vehiclecraft/sim/drive-dynamics-step.hpp"
#include "vehiclecraft/world/vehicle-contract.hpp"
using namespace vehiclecraft;
static const std::vector<sim::TrackRing> kNone;
static sim::DriveState step(const sim::DriveState& s, const sim::DriveBody& b, sim::DriveInput in, sim::DrivingStyleKind st,
                            const std::vector<sim::TrackRing>* walls = &kNone, const sim::GroundSampler* g = nullptr) {
  sim::StepDriveRequest r; r.state=&s; r.input=in; r.body=&b; r.walls=walls; r.drivingStyle=st; r.groundOf=g; return sim::stepDrive(r);
}
static double speed(const sim::DriveState& s){return std::hypot(s.velocityXMetersPerSecond,s.velocityZMetersPerSecond);}
int main(int argc,char**argv){
  const sim::DrivingStyleKind st = std::string(argv[2])=="arcade"?sim::DrivingStyleKind::Arcade:sim::DrivingStyleKind::Simcade;
  auto def = world::loadVehicleContractFile(argv[1]); if(!def){std::puts("erro contrato");return 1;}
  const auto body = sim::driveBodyOf(def->geometryMetadata());
  const double dt = sim::kPhysicsStepSeconds;
  // 0-100
  sim::DriveState s; double t=0; sim::DriveInput gas; gas.isThrottlePressed=true;
  while(speed(s)<100/3.6 && t<60){ s=step(s,body,gas,st); t+=dt; }
  std::printf("0-100 km/h: %.2f s\n", t);
  // frenagem 100-0
  while(speed(s)<100/3.6) { s=step(s,body,gas,st);} 
  double z0=s.zMeters, x0=s.xMeters; sim::DriveInput br; br.isBrakePressed=true; t=0; double maxYaw=0;
  while(s.velocityZMetersPerSecond>0.2 && t<20){ s=step(s,body,br,st); t+=dt; maxYaw=std::max(maxYaw,std::abs(s.yawRateRadiansPerSecond)); }
  std::printf("frenagem 100-0: %.2f m em %.2f s (desvio lateral %.3f m, yaw max %.4f rad/s)\n", std::hypot(s.zMeters-z0,s.xMeters-x0), t, std::abs(s.xMeters-x0), maxYaw);
  // círculo: segura esquerda a ~60 km/h com acelerador modulado por velocidade
  for (double target : {40.0/3.6, 70.0/3.6}) {
  sim::DriveState c; c.velocityZMetersPerSecond=target; double latMax=0, latSum=0; int n=0; double yawSum=0;
  for(int i=0;i<int(12/dt);++i){ sim::DriveInput in; in.isLeftPressed=true; in.isThrottlePressed = speed(c)<target; c=step(c,body,in,st);
    if(i>int(6/dt)){ double lat=speed(c)*c.yawRateRadiansPerSecond; if(st==sim::DrivingStyleKind::Arcade){ lat=c.previousLateralAccelerationMetersPerSecondSquared;} latSum+=std::abs(lat); latMax=std::max(latMax,std::abs(lat)); yawSum+=c.yawRateRadiansPerSecond; ++n; } }
  std::printf("círculo alvo %.0f km/h: v=%.1f km/h lat médio=%.2f g max=%.2f g raio~%.1f m\n", target*3.6, speed(c)*3.6, latSum/n/9.81, latMax/9.81, n&&yawSum?speed(c)/std::abs(yawSum/n):0);
  }
  // lombada: 8 cm por 1 m em z=60, a 60 km/h
  sim::GroundSampler bump=[](double x,double z,double h,double wb){ (void)x;
    auto hgt=[](double zz){ double d=zz-60; return std::abs(d)<0.5? 0.08*std::cos(d*M_PI)*0.5+0.04:0.0;};
    double zf=z+std::cos(h)*wb*0.5, zr=z-std::cos(h)*wb*0.5; sim::GroundUnderAxles g; g.heightMeters=(hgt(zf)+hgt(zr))*0.5; g.slope=(hgt(zf)-hgt(zr))/wb; g.isOnBump=hgt(zf)>0||hgt(zr)>0; return g;};
  sim::DriveState b; b.velocityZMetersPerSecond=60/3.6; double vmax=0, hmax=0; int air=0; double v0=speed(b);
  for(int i=0;i<int(6/dt);++i){ sim::DriveInput in; in.isThrottlePressed = speed(b)<60/3.6; b=step(b,body,in,st,&kNone,&bump);
    vmax=std::max(vmax,std::abs(b.verticalVelocityMetersPerSecond)); hmax=std::max(hmax,b.heightMeters); air+=b.isAirborne; }
  std::printf("lombada 8 cm a 60 km/h: |vy| max %.3f m/s, altura max %.3f m, passos no ar %d, v final %.1f km/h (v0 %.1f), heading %.4f rad, x %.3f m\n", vmax,hmax,air,speed(b)*3.6,v0*3.6,b.headingRadians,b.xMeters);
  // muro: parede em x=4 (anel quadrado grande), carro a 15 m/s rumo +X com heading 30 graus
  std::vector<sim::TrackRing> walls{{{4,-100},{4,100},{-100,100},{-100,-100}}};
  sim::DriveState w; w.headingRadians=M_PI/2-0.5236; w.velocityXMetersPerSecond=15*std::sin(w.headingRadians); w.velocityZMetersPerSecond=15*std::cos(w.headingRadians);
  double xmax=-1e9; bool nan=false;
  for(int i=0;i<int(3/dt);++i){ w=step(w,body,sim::kNoDriveInput,st,&walls); xmax=std::max(xmax,w.xMeters); nan|=std::isnan(w.xMeters)||std::isnan(w.zMeters);}
  std::printf("muro a 54 km/h, 30 graus: x max do centro %.3f m (muro x=4, meia-largura %.2f), v após 3 s %.1f km/h, heading %.3f rad, nan=%d\n", xmax, body.halfWidthMeters, speed(w)*3.6, w.headingRadians, nan);
}
