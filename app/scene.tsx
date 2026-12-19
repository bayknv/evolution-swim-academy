"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Environment,
  Lightformer,
  RoundedBox,
  ContactShadows,
} from "@react-three/drei";
import * as T from "three";
import { useMemo, useRef } from "react";
type V = [number, number, number];
const red = "#f20c21",
  ink = "#141920",
  steel = "#909da9",
  white = "#f2f6fc",
  tau = Math.PI * 2;
function Orb({
  at = [0, 0, 0],
  size,
  tint = ink,
  rot = [0, 0, 0],
  metal = 0.5,
}: {
  at?: V;
  size: V;
  tint?: string;
  rot?: V;
  metal?: number;
}) {
  return (
    <mesh position={at} scale={size} rotation={rot}>
      <sphereGeometry args={[1, 36, 24]} />
      <meshStandardMaterial color={tint} metalness={metal} roughness={0.26} />
    </mesh>
  );
}
function Wire({ p, c, r = 0.04 }: { p: V[]; c: string; r?: number }) {
  const path = useMemo(
    () => new T.CatmullRomCurve3(p.map((a) => new T.Vector3(...a))),
    [p],
  );
  return (
    <mesh>
      <tubeGeometry args={[path, 64, r, 10, false]} />
      <meshStandardMaterial color={c} metalness={0.45} roughness={0.25} />
    </mesh>
  );
}
function Box({
  at,
  size,
  tint = ink,
  rot = [0, 0, 0],
  radius = 0.08,
}: {
  at: V;
  size: V;
  tint?: string;
  rot?: V;
  radius?: number;
}) {
  return (
    <RoundedBox
      position={at}
      args={size}
      rotation={rot}
      radius={radius}
      smoothness={4}
    >
      <meshStandardMaterial
        color={tint}
        roughness={0.32}
        metalness={tint === steel ? 0.85 : 0.25}
      />
    </RoundedBox>
  );
}
function Gear({ index }: { index: number }) {
  const logo = useMemo(() => {
    let canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 180;
    const c = canvas.getContext("2d")!;
    c.font = "italic 900 185px Arial";
    c.fillStyle = "white";
    c.fillText("ESA", 43, 163);
    return new T.CanvasTexture(canvas);
  }, []);
  if (index === 0)
    return (
      <group rotation={[0.17, 0.28, -0.2]} position={[0, 0, 0.35]}>
        {[-1, 1].map((i) => (
          <group
            key={i}
            position={[i * 0.91, 0, 0]}
            rotation={[0, i * 0.26, i * 0.15]}
          >
            <Orb size={[0.89, 0.58, 0.49]} />
            <Orb at={[0, 0, 0.11]} size={[0.86, 0.54, 0.44]} tint={red} />
            <Orb at={[0, 0, 0.19]} size={[0.8, 0.46, 0.4]} tint="#262735" />
            <Orb
              at={[0, 0, 0.25]}
              size={[0.75, 0.426, 0.38]}
              tint="#bd3133"
              metal={0.95}
            />
            <Box
              at={[i * 0.87, 0.02, -0.03]}
              size={[0.36, 0.36, 0.26]}
              radius={0.09}
            />
          </group>
        ))}
        <Wire
          p={[
            [-0.3, 0, 0],
            [0, 0.06, 0.15],
            [0.3, 0, 0],
          ]}
          r={0.108}
          c={steel}
        />
        {[-1, 1].map((i) => (
          <Wire
            key={i}
            c={i === 1 ? red : ink}
            r={0.085}
            p={[
              [-1.8, 0, -0.24],
              [-1.97, i * 0.12, -1],
              [-1.46, i * 0.26, -2.75],
              [0, i * 0.26, -3.25],
              [1.46, i * 0.26, -2.75],
              [1.97, i * 0.12, -1],
              [1.8, 0, -0.24],
            ]}
          />
        ))}
      </group>
    );
  if (index === 1)
    return (
      <group rotation={[-0.08, 0, 0.32]} position={[0, -0.7, 0]}>
        <mesh scale={[1.7, 1.85, 1.46]}>
          <sphereGeometry args={[1, 72, 46, 0, tau, 0, 1.71]} />
          <meshStandardMaterial
            color={red}
            side={T.DoubleSide}
            roughness={0.34}
          />
        </mesh>
        <mesh
          position={[0, -0.25, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[1, 0.86, 1]}
        >
          <torusGeometry args={[1.68, 0.04, 12, 90]} />
          <meshStandardMaterial color="#a31724" />
        </mesh>
        <mesh position={[0, 0.57, 1.38]} rotation={[-0.34, 0, 0]}>
          <planeGeometry args={[1.55, 0.53]} />
          <meshBasicMaterial transparent map={logo} />
        </mesh>
      </group>
    );
  if (index === 2)
    return (
      <group rotation={[0.2, 0.3, -0.42]}>
        {[-1, 1].map((i) => (
          <group
            key={i}
            position={[0.65 * i, 0.22 * i, 0]}
            rotation={[0, 0.2, i * 0.06]}
          >
            <Box
              at={[0, -0.47, 0]}
              size={[1.14, 2.12, 0.14]}
              radius={0.07}
              tint={red}
            />
            <Orb at={[0, 0.58, 0.05]} size={[0.53, 1.1, 0.34]} />
            <Orb
              at={[0, 0.88, 0.16]}
              size={[0.45, 0.66, 0.28]}
              tint="#303943"
            />
            <Orb
              at={[0, 0.89, 0.21]}
              size={[0.39, 0.57, 0.25]}
              tint="#05080b"
            />
            {[-1, 1].map((j) => (
              <Wire
                key={j}
                p={[
                  [0.52 * j, -1.47, 0],
                  [0.48 * j, -0.45, 0.08],
                  [0.4 * j, 0.8, 0.04],
                ]}
                c={ink}
                r={0.07}
              />
            ))}
          </group>
        ))}
      </group>
    );
  if (index === 3)
    return (
      <group rotation={[0.22, -0.4, -0.32]}>
        <Box
          at={[0, 0, 0]}
          size={[2.18, 3.14, 0.4]}
          radius={0.197}
          tint={red}
        />
        {[-1, 1].map((i) => (
          <Box
            key={i}
            at={[i * 0.49, 1.02, 0.135]}
            radius={0.115}
            size={[0.69, 0.25, 0.19]}
          />
        ))}
        <mesh position={[0, -0.15, 0.21]}>
          <planeGeometry args={[1.5, 0.52]} />
          <meshBasicMaterial transparent map={logo} />
        </mesh>
      </group>
    );
  return (
    <group rotation={[0.22, 0.6, 0]}>
      <Box at={[0, -1, 0]} size={[2.38, 0.22, 2.24]} tint={steel} />
      <Box at={[0, -0.2, 0]} size={[1.6, 1.72, 1.6]} tint={white} />
      <Box at={[0, 0.73, 0]} size={[2.62, 0.24, 2.82]} tint={steel} />
      <Box at={[0, 0.88, 0]} size={[2.55, 0.08, 2.8]} tint={red} />
      <Box at={[0, 1.05, -0.83]} size={[2, 0.2, 0.78]} rot={[-0.42, 0, 0]} />
      <Wire
        r={0.08}
        c={steel}
        p={[
          [-0.9, 0.7, 1.23],
          [-0.9, 0.34, 1.58],
          [-0.77, 0.2, 1.67],
          [0.77, 0.2, 1.67],
          [0.9, 0.34, 1.58],
          [0.9, 0.7, 1.23],
        ]}
      />
    </group>
  );
}
function Arm({ side, clock }: { side: number; clock: { current: number } }) {
  const upper = useRef<T.Group>(null!),
    lower = useRef<T.Group>(null!);
  const curve = useMemo(
    () =>
      new T.CatmullRomCurve3(
        [
          [-1, 0, 0.18],
          [-0.81, -0.31, 0.28],
          [-0.34, -0.61, 0.35],
          [0.42, -0.59, 0.28],
          [0.97, -0.05, 0.16],
          [0.58, 0.37, 0.39],
          [-0.15, 0.48, 0.63],
          [-0.81, 0.24, 0.47],
        ].map(([x, y, z]) => new T.Vector3(x, y, z * side)),
        true,
      ),
    [side],
  );
  const axis = new T.Vector3(1, 0, 0);
  useFrame(() => {
    const phase = (clock.current * 0.5 + (side > 0 ? 0.5 : 0)) % 1;
    const w = curve.getPoint(phase),
      dir = w.clone().normalize();
    const bend = new T.Vector3(0.1, 1, side * 0.48);
    bend.addScaledVector(dir, -dir.dot(bend)).normalize();
    const joint = w
      .clone()
      .multiplyScalar(0.5)
      .addScaledVector(
        bend,
        Math.sqrt(Math.max(0, 0.54 ** 2 - w.lengthSq() / 4)),
      );
    upper.current.quaternion.setFromUnitVectors(
      axis,
      joint.clone().normalize(),
    );
    lower.current.position.copy(joint);
    lower.current.quaternion.setFromUnitVectors(axis, w.sub(joint).normalize());
  });
  return (
    <group position={[-0.53, 0, 0.32 * side]}>
      <group ref={upper}>
        <Orb size={[0.355, 0.16, 0.155]} at={[0.22, 0, 0]} tint="#333841" />
        <Orb size={[0.19, 0.165, 0.172]} tint="#202633" />
        <Wire
          c={red}
          p={[
            [0, 0.14, 0.06 * side],
            [0.24, 0.13, 0.08 * side],
            [0.49, 0.075, 0.05 * side],
          ]}
          r={0.016}
        />
      </group>
      <group ref={lower}>
        <Orb size={[0.33, 0.105, 0.103]} at={[0.235, 0, 0]} tint="#4c535c" />
        <Orb at={[0.61, 0, 0]} size={[0.19, 0.049, 0.102]} tint={steel} />
        <Orb size={[0.04, 0.082, 0.087]} at={[0.48, 0, 0]} tint={red} />
      </group>
    </group>
  );
}
function Swimmer({ clock }: { clock: { current: number } }) {
  const body = useRef<T.Group>(null!),
    legs = useRef<T.Group>(null!),
    head = useRef<T.Group>(null!);
  useFrame(() => {
    const phase = clock.current * Math.PI;
    body.current.rotation.x = 0.36 * Math.sin(phase);
    head.current.rotation.x = 0.45 + 0.42 * Math.cos(phase);
    legs.current.children.forEach((g, i) => {
      g.rotation.z = 0.16 * Math.sin(phase * 3 + i * Math.PI);
      g.children[1].rotation.z =
        0.24 * Math.max(0, Math.sin(phase * 3 - 0.78 + i * Math.PI));
    });
  });
  return (
    <group ref={body}>
      <Orb at={[-0.3, 0, 0]} size={[0.55, 0.255, 0.395]} tint="#262d37" />
      <Orb at={[0.21, -0.025, 0]} size={[0.6, 0.184, 0.263]} />
      <Orb at={[0.65, 0.005, 0]} size={[0.34, 0.214, 0.278]} tint="#252b34" />
      <Orb at={[-0.7, 0, 0]} size={[0.23, 0.139, 0.156]} tint="#303642" />
      <group ref={head} position={[-0.93, 0, 0]}>
        <Orb size={[0.265, 0.22, 0.216]} tint={steel} />
        <Orb at={[-0.06, 0.06, 0]} size={[0.249, 0.2, 0.232]} tint={red} />
        <Orb
          at={[-0.09, -0.106, 0]}
          size={[0.177, 0.132, 0.232]}
          tint="#080b0f"
        />
        <Orb at={[0, -0.2, 0]} size={[0.05, 0.07, 0.05]} tint={steel} />
        {[-1, 1].map((i) => (
          <Orb
            key={i}
            at={[-0.081, -0.177, 0.14 * i]}
            size={[0.112, 0.067, 0.112]}
            tint="#8e1523"
            metal={0.92}
          />
        ))}
      </group>
      {[-1, 1].map((i) => (
        <group key={i}>
          <Arm side={i} clock={clock} />
          <Wire
            r={0.015}
            c={red}
            p={[
              [-0.64, 0.153, i * 0.24],
              [-0.33, 0.12, i * 0.35],
              [0.05, 0.08, i * 0.26],
              [0.51, 0.07, i * 0.235],
              [0.75, 0.06, i * 0.255],
            ]}
          />
        </group>
      ))}
      <group ref={legs}>
        {[-1, 1].map((i) => (
          <group key={i} position={[0.64, 0, i * 0.146]}>
            <Orb at={[0.39, 0, 0]} size={[0.51, 0.173, 0.14]} tint="#252d38" />
            <group position={[0.79, 0, 0]}>
              <Orb
                at={[0.37, 0, 0]}
                size={[0.47, 0.11, 0.098]}
                tint="#323944"
              />
              <Orb
                at={[0.87, -0.05, 0]}
                size={[0.247, 0.067, 0.092]}
                rot={[0, 0, -0.28]}
                tint={steel}
              />
            </group>
          </group>
        ))}
      </group>
    </group>
  );
}
const vertex =
  "varying vec2 pos;void main(){pos=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
const fragment = `varying vec2 pos;uniform float t;
void main(){
vec2 p=pos*vec2(19.,13.);float v=0.;
for(int k=1;k<5;k++){float f=float(k);p+=sin(p.yx*1.18+t*.18*f)/f;v+=abs(sin(p.x+p.y+sin(t*.3)))/4.;}
float c=pow(1.-v,5.);float ray=pow(0.5+0.5*sin(p.x*1.3+pos.y*4.+t*.1),5.);
gl_FragColor=vec4(vec3(.025,.055,.08)+vec3(.44,.65,.74)*(c+.18*ray)*pow(pos.y,2.)+vec3(.12,.15,.18)*pow(pos.y,3.),1.);
}`;
function World({ item, paused }: { item: number; paused: boolean }) {
  const root = useRef<T.Group>(null!),
    clock = useRef(0),
    particles = useRef<T.Points>(null!),
    light = useRef<T.PointLight>(null!);
  const water = useMemo(() => ({ t: { value: 0 } }), []);
  const bubbles = useMemo(
    () =>
      Float32Array.from(
        { length: 1800 },
        (_, i) => (Math.random() - 0.5) * [12, 6, 5][i % 3],
      ),
    [],
  );
  const paths = useMemo(
    () =>
      Array.from(
        { length: 9 },
        (_, j) =>
          new T.CatmullRomCurve3(
            Array.from(
              { length: 20 },
              (_, i) =>
                new T.Vector3(
                  -0.45 + i * 0.45,
                  0.19 * Math.sin(i * 0.6 + j * 0.15) + 0.065 * j - 0.18,
                  -0.38 + 0.07 * j + 0.18 * Math.sin(i * 0.65),
                ),
            ),
          ),
      ),
    [],
  );
  useFrame(({ pointer, camera }, dt) => {
    if (paused) return;
    const t = (clock.current += Math.min(dt, 0.05));
    water.t.value = t;
    const g = root.current;
    light.current.position.set(pointer.x * 4, 2 + pointer.y * 3, 3);
    if (item < 0) {
      const el = document.getElementById("movement")?.parentElement;
      const v = el
        ? T.MathUtils.clamp(
            -el.getBoundingClientRect().top / innerHeight,
            0,
            1.2,
          )
        : 0;
      camera.position.set(
        -1.2 - 2 * v + pointer.x * 0.55,
        0.45 + 0.6 * v + pointer.y * 0.5,
        5.8 - 1.4 * v,
      );
      camera.lookAt(0, 0, 0);
      g.position.set(-0.06 - 0.47 * v, 0.18 + 0.065 * Math.sin(t * 3), 0);
      g.rotation.y = -0.13 - 0.18 * v;
      particles.current.position.x = (t % 2) - 1;
      particles.current.rotation.x = 0.05 * t;
    } else {
      g.rotation.y = T.MathUtils.lerp(
        g.rotation.y,
        Math.sin(t * 0.56) * 0.52 + pointer.x * 1.35,
        0.065,
      );
      g.rotation.x = T.MathUtils.lerp(g.rotation.x, pointer.y * -0.64, 0.065);
      g.position.y = 0.1 * Math.sin(t * 1.3);
    }
  });
  return (
    <>
      <ambientLight intensity={0.72} />
      <pointLight ref={light} intensity={26} color="#f7fcff" />
      <directionalLight position={[0, 5, -2]} intensity={3} />
      <pointLight position={[1, 0, -1.5]} color="#ff0012" intensity={25} />
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={4}
          position={[0, 4, 0]}
          scale={[8, 2, 1]}
          rotation-x={Math.PI / 2}
        />
        <Lightformer
          color="#f42c32"
          intensity={3}
          position={[4, 0, 0]}
          scale={[2, 5, 1]}
          rotation-y={-Math.PI / 2}
        />
        <Lightformer
          intensity={3}
          position={[-4, 0, 0]}
          scale={[2, 7, 1]}
          rotation-y={Math.PI / 2}
        />
      </Environment>
      {item < 0 ? (
        <>
          <mesh position={[0, 0, -5]}>
            <planeGeometry args={[47, 19]} />
            <shaderMaterial
              uniforms={water}
              vertexShader={vertex}
              fragmentShader={fragment}
            />
          </mesh>
          <points ref={particles}>
            <bufferGeometry>
              <bufferAttribute
                attach="attributes-position"
                args={[bubbles, 3]}
              />
            </bufferGeometry>
            <pointsMaterial
              size={0.016}
              color="#d1ecff"
              transparent
              opacity={0.63}
            />
          </points>
          <group ref={root}>
            <Swimmer clock={clock} />
            {paths.map((path, j) => (
              <mesh key={j}>
                <tubeGeometry
                  args={[path, 100, j === 3 ? 0.019 : 0.006, 6, false]}
                />
                <meshBasicMaterial
                  color={j === 3 ? "#ff4a47" : red}
                  transparent
                  opacity={j === 3 ? 1 : 0.47}
                />
              </mesh>
            ))}
          </group>
        </>
      ) : (
        <>
          <group ref={root}>
            <Gear index={item} />
          </group>
          <ContactShadows
            position={[0, -1.95, 0]}
            opacity={0.58}
            blur={2.5}
            scale={8}
            resolution={128}
            frames={2}
          />
        </>
      )}
    </>
  );
}
export default function Scene(props: { item: number; paused: boolean }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true }}
      frameloop={props.paused ? "demand" : "always"}
      camera={{ position: [0, 0, 6], fov: 43 }}
      style={{ touchAction: "pan-y" }}
    >
      <World {...props} />
    </Canvas>
  );
}
