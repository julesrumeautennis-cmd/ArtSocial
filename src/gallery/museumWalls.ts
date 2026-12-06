import * as THREE from 'three'
import { GALLERY_PASSAGES } from '../core/layout'
import type { Wall } from '../core/types'
import { cellRect, course, Faces, panel, tint, type V3 } from './museumGeometry'
import { lightwell, daylight, windowLight } from './museumLight'
import { opposite, reveal, type Chamber } from './museumPlan'
import { wallAngle } from './space'
import { interiorGlass } from './museumGlass'
import { windowApron } from './museumGarden'

// The plaster and all trim below 4.2 m sit behind the measured hanging plane.
const plasterZ = -.065
interface Opening {
  center: number
  radius: number
  height: number
  bottom: number
  rise: number
  window: boolean
}

function openingFor(room: Chamber, side: Wall, closed: Set<Wall>, width: number): Opening | undefined {
  const main = room.name === 'gallery'
  const passageSide = room.name === 'gallery' ? side : room.name
  const reserved = GALLERY_PASSAGES[passageSide]
  if (reserved && (main || side === opposite[passageSide]) && !closed.has(passageSide)) {
    const radius = reserved.width / 200
    return { center: main ? reserved.center / 100 - width / 2 : 0, radius, height: reserved.height / 100,
      bottom: 0, rise: radius * .78, window: false }
  }
  if (!main && side === room.name) {
    const radius = room.name === 'south' ? .80 : .95
    return { center: 0, radius, height: room.spring - .53, bottom: .91, rise: radius * .88, window: true }
  }
}

function archHeight(x: number, o: Opening) {
  const u = THREE.MathUtils.clamp((x - o.center) / o.radius, -1, 1)
  return o.height - o.rise + o.rise * Math.sqrt(1 - u * u)
}

function plasterField(room: Chamber, side: Wall, width: number, opening: Opening | undefined, material: THREE.Material) {
  const points: number[] = [], colors: number[] = [], uv: number[] = [], indices: number[] = []
  const well = lightwell(room), pigment = new THREE.Color(room.pigment)
  const half = width / 2 + .065
  const dim = { north: 1.04, east: .96, south: .91, west: .99 }[side]
  function strip(left: number, right: number, bottom: number | ((x: number) => number), top: number, curved = false) {
    const nx = Math.max(curved ? 40 : 3, Math.ceil((right - left) * 6))
    const ny = Math.max(4, Math.ceil(top * 7))
    const index0 = points.length / 3
    for (let j = 0; j <= ny; j++) {
      for (let i = 0; i <= nx; i++) {
        const t = i / nx
        const x = THREE.MathUtils.lerp(left, right, curved ? (1 - Math.cos(Math.PI * t)) / 2 : t)
        const base = typeof bottom === 'number' ? bottom : bottom(x)
        const y = THREE.MathUtils.lerp(base, top, j / ny)
        const wx = side === 'north' ? x : side === 'south' ? -x : (side === 'east' ? 1 : -1) * room.width / 2
        const wz = side === 'west' ? -x : side === 'east' ? x : (side === 'south' ? 1 : -1) * room.depth / 2
        const edge = Math.max(0, half - Math.abs(x))
        const ground = .14 * Math.exp(-y / .26)
        const corner = .16 * Math.exp(-edge / .48)
        const ceilingDistance = room.spring - y
        const overhang = .18 * Math.exp(-ceilingDistance / .20) + .035 * Math.exp(-ceilingDistance / .6)
        let casingShadow = 0
        if (opening) {
          const u = Math.abs(x - opening.center), above = y - (opening.height - opening.rise)
          const distance = above < 0 ? u - opening.radius : (Math.hypot(u / opening.radius, above / opening.rise) - 1) * opening.radius
          if (y >= opening.bottom) casingShadow = .16 * Math.exp(-((distance - .166) ** 2) / .004)
          if (opening.window && y <= opening.bottom - .10) {
            const width = 1 - THREE.MathUtils.smoothstep(u,opening.radius+.08,opening.radius+.23)
            casingShadow += .34 * width * Math.exp(-(opening.bottom-.10-y)/.092)
          }
        }
        const wash = .06 * (1 + Math.cos(x * .7)) * (.3 + .7 * Math.exp(-((y - 2.45) ** 2) / 1.8))
        const solar = daylight(wx, y, wz, well), sky = windowLight(room,wx,y,wz)
        const lit = dim + wash - ground - corner - overhang - casingShadow
        points.push(x, y, plasterZ)
        uv.push(x, y)
        colors.push(pigment.r * (lit + .27 * solar + .18 * sky), pigment.g * (lit + .22 * solar + .22 * sky), pigment.b * (lit + .14 * solar + .27 * sky))
        if (i < nx && j < ny) {
          const a = index0 + i + j * (nx + 1)
          indices.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1)
        }
      }
    }
  }
  if (opening) {
    const l = opening.center - opening.radius, r = opening.center + opening.radius
    strip(-half, l, 0, room.spring)
    strip(l, r, x => archHeight(x, opening), room.spring, true)
    if (opening.bottom) strip(l, r, 0, opening.bottom)
    strip(r, half, 0, room.spring)
  } else strip(-half, half, 0, room.spring)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return new THREE.Mesh(geo, material)
}

function archPath(o: Opening, offset: number, z: number): V3[] {
  const x = o.center, r = o.radius + offset, spring = o.height - o.rise, rise = o.rise + offset
  const path: V3[] = [[x - r, o.bottom, z]]
  for (let i = 0; i <= 40; i++) {
    const a = Math.PI * i / 40
    path.push([x - r * Math.cos(a), spring + rise * Math.sin(a), z])
  }
  path.push([x + r, o.bottom, z])
  return path
}
function ribbon(f: Faces, a: V3[], b: V3[], color: number, light?: (point: V3) => number) {
  for (let i = 0; i < a.length - 1; i++) {
    const azimuth = 1 - .055 * Math.cos(i / (a.length - 2) * Math.PI)
    const quad: [V3, V3, V3, V3] = [a[i], a[i + 1], b[i + 1], b[i]]
    f.quad(...quad, light ? quad.map(point => tint(color, azimuth * light(point))) : tint(color, azimuth))
  }
}
// A timber glazing bar has a square rear web, a tapered moulded face and
// sloping glazing putty. Its silhouette and visible sides change in profile.
function glazingBar(f: Faces, ax: number, ay: number, bx: number, by: number, half: number, z: number) {
  const length = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / length, ny = (bx - ax) / length
  const profile = [[-1,-.049,0x796e58],[-1,-.012,0x9d947e],[-.75,-.007,0xcbbea1],[-.49,0,0xe6ddc5],
    [.49,0,0xc4b79f],[.75,-.007,0xb4a98d],[1,-.012,0x847963],[1,-.049,0x8d826a]]
  for (let j = 0; j < profile.length - 1; j++) {
    const [w0,d0,hex] = profile[j], [w1,d1] = profile[j+1]
    const v = (x: number, y: number, w: number, depth: number): V3 => [x + nx*w*half,y + ny*w*half,z + depth]
    f.quad(v(ax,ay,w0,d0),v(bx,by,w0,d0),v(bx,by,w1,d1),v(ax,ay,w1,d1),tint(hex),
      [[ax+w0*half,ay],[ax+w0*half,ay+length/1.83],[ax+w1*half,ay+length/1.83],[ax+w1*half,ay]])
  }
}

function timberSash(f: Faces, o: Opening) {
  const inner: Opening = { ...o, radius: o.radius - .075, height: o.height - .075, rise: o.rise - .075, bottom: o.bottom + .082 }
  const profile = [[0,-.320,0x847761],[-.013,-.286,0xe7dcca],[-.020,-.244,0xb0a38b],
    [-.036,-.239,0xd3c7ac],[-.052,-.242,0xe0d6c2],[-.063,-.259,0xb2a48b],[-.075,-.288,0x8d816b],[-.075,-.327,0x9c9783]]
  for (let i = 0; i < profile.length-1; i++) {
    const [offset,z,hex] = profile[i], [next,nz] = profile[i+1]
    ribbon(f,archPath(o,offset,z),archPath(o,next,nz),hex)
  }
  const { center: x, radius: r, bottom, height, rise } = inner
  const spring = height - rise, front = -.246
  const l = x-r, right = x+r
  course(f,o.center-o.radius,o.center+o.radius,o.bottom,-.321,
    [[0,0,.73],[.013,.066,.88],[.064,.08,1.05],[.082,.041,.97],[.082,0,.81]],0xdbd0b9,true)
  const cross = (bottom + spring) / 2
  for (const v of [-.5,0,.5]) {
    glazingBar(f,x+v*r,bottom,x+v*r,cross-.022,.017,front-.013)
    glazingBar(f,x+v*r,cross+.022,x+v*r,spring-.038,.017,front-.013)
  }
  glazingBar(f,l,cross,right,cross,.022,front-.008)
  const arc = archPath(inner,0,-.31).slice(1,-1)
  for (const i of [8,16,24,32]) {
    const [rx,ry] = arc[i]
    glazingBar(f,x,spring+.021,rx,ry,.014,front-.017)
  }
  glazingBar(f,l,spring,right,spring,.038,front+.002)
  const paneZ = -.300, outline = archPath(inner,0,paneZ)
  ribbon(f,outline,archPath(inner,0,paneZ - .0045),0x809387)
  return { outline, middle: [x,(bottom+spring)/2,paneZ] as V3 }
}
// The stool bears into both jambs. Its solid ends and the returned
// underside remain visible when the visitor stands beside the opening.
function limestoneSill(f: Faces, o: Opening) {
  const base = o.bottom - .110, half = o.radius+.15
  const path = [[-.34,.015,.74],[-.071,.015,.70],[-.052,.021,.79],[.047,.021,.73],[.050,.012,.64],[.066,.012,.84],
    [.082,.031,.96],[.087,.046,1.02],[.087,.080,1.08],[.080,.096,1.14],[.064,.109,1.16],[-.34,.125,1.10]]
  const at = (i: number, sign: number): V3 => [o.center+half*sign,base+path[i][1],path[i][0]]
  for (let i = 0; i < path.length; i++) {
    const j = (i+1)%path.length
    f.quad(at(i,-1),at(i,1),at(j,1),at(j,-1),tint(0xcac0a9,path[i][2]))
    for (const sign of [-1,1]) {
      const hub: V3 = [o.center+half*sign,base+.064,-.075]
      f.quad(at(i,sign),at(j,sign),hub,hub,tint(0xcac0a9,sign === -1 ? .91 : 1.01))
    }
  }
}

function sashCatch(f: Faces, o: Opening) {
  const x = o.center, y = (o.bottom + .082 + o.height - o.rise) / 2, z = -.241
  // Horizontal keeper and short turn handle on the meeting rail.
  const base = [[-.034,-.011],[.028,-.011],[.035,-.004],[.035,.004],[.028,.011],[-.034,.011],[-.039,.005],[-.039,-.005]]
  const ring = (depth: number, scale: number): V3[] => base.map(([u,v]) => [x+u*scale,y+v*scale,z+depth])
  f.skin(ring(0,1),ring(.005,.95),tint(0x796444))
  const top = ring(.005,.95), hub: V3 = [x,y,z+.005]
  for (let i=0;i<top.length;i++) f.quad(top[i],top[(i+1)%top.length],hub,hub,tint(0xb39c70))
  const lever = (dz: number): V3[] => [[x-.006,y-.004,z+dz],[x+.037,y+.011,z+dz],[x+.037,y+.018,z+dz],[x-.008,y+.005,z+dz]]
  f.skin(lever(.009),lever(.017),tint(0x87734c))
  const l = lever(.017)
  f.quad(l[0],l[1],l[2],l[3],tint(0xc2a97a))
}
function architrave(f: Faces, o: Opening, primary: boolean) {
  const section = [[0,-.026,0xd0c3ac],[.012,-.012,0xeadeca],[.032,-.012,0xb8a88e],
    [.045,-.033,0xb4a48b],[.065,-.028,0xdaceb5],[.105,-.015,0xe5dac5],
    [.136,-.006,0xf0e7d4],[.152,-.010,0xc1b39b],[.165,-.051,0xbaad99],[.177,plasterZ+.001,0xc2b7a6]]
  for (let j = 0; j < section.length - 1; j++) {
    const [s,z,color] = section[j], [sn,zn] = section[j + 1]
    ribbon(f,archPath(o,s,z),archPath(o,sn,zn),color)
  }
  const impost = o.height - o.rise
  for (const sign of [-1,1]) {
    const middle = o.center + sign * (o.radius + .085)
    course(f,middle-.12,middle+.12,impost-.058,-.055,[[0,.008,.76],[.012,.043,.99],[.064,.043,1.07],[.076,.009,1]],0xe5dac7,true)
    course(f,middle-.105,middle+.105,o.bottom,-.06,[[0,.035,.88],[.17,.035,.99],[.195,.01,1]],0xd2c6b1,true)
  }
  if (!primary && !o.window) return
  const back = o.window ? -.31 : -reveal + .027
  const depths = o.window ? [-.026,-.064,-.138,-.202,-.256,-.286,back] : [-.026,-.085,back + .06,back]
  const colours = o.window ? [0xbdb4a1,0xd5cebf,0xddd8c9,0xd5d1c0,0xbbb6a8,0x978e7c] : [0xc8bba4,0xd9cbb3,0xc2b89e]
  const returnLight = ([x,y,z]: V3) => {
    const facing = (x - o.center) / o.radius
    const parquetBounce = .27 * Math.exp(-y / 1.40)
    const sky = .10 * (1 + facing) * Math.max(.2, 1 + z / reveal)
    return .90 + parquetBounce + sky
  }
  for (let j = 0; j < depths.length - 1; j++) {
    ribbon(f,archPath(o,0,depths[j]),archPath(o,0,depths[j+1]),colours[j],returnLight)
  }
}
function openingShadow(o: Opening, material: THREE.Material) {
  const shadow = new Faces(), z = plasterZ + .0015
  // Contact under the outer fillet fades in centimetres. The receiving wall
  // keeps its own pigment and plaster relief beneath the translucent shadow.
  const shades = [[.159,.66],[.187,.73],[.208,.85],[.245,.95],[.298,1]]
  const neutral = (v: number) => new THREE.Color().setRGB(v,v,v)
  for (let j=0;j<shades.length-1;j++) {
    const a=archPath(o,shades[j][0],z), b=archPath(o,shades[j+1][0],z)
    for (let i=0;i<a.length-1;i++) {
      const inner=neutral(shades[j][1]), outer=neutral(shades[j+1][1])
      shadow.quad(a[i],a[i+1],b[i+1],b[i],[inner,inner,outer,outer])
    }
  }
  if (o.window) {
    const full=o.radius+.145, top=o.bottom-.105
    const xx=[-full-.14,-full-.05,-full+.02,full-.02,full+.05,full+.14]
    const across=[0,.52,1,1,.52,0], yy=[0,.018,.065,.12,.21], down=[.46,.39,.22,.09,0]
    for(let j=0;j<yy.length-1;j++) for(let i=0;i<xx.length-1;i++){
      const pt=(col:number,row:number): V3 => [o.center+xx[col],top-yy[row],z]
      const hue=(col:number,row:number) => neutral(1-across[col]*down[row])
      shadow.quad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),[hue(i,j),hue(i+1,j),hue(i+1,j+1),hue(i,j+1)])
    }
  }
  const mesh=shadow.mesh(material)
  mesh.renderOrder=1
  mesh.raycast=()=>{}
  return mesh
}
function dado(f: Faces, left: number, right: number, color: number) {
  const z = plasterZ + .012
  const divisions = Math.ceil((right - left) / .50)
  for (let i = 0; i < divisions; i++) {
    const a = left + (right-left)*i/divisions, b = left + (right-left)*(i+1)/divisions
    cellRect(f,a,0,b,.72,z,tint(color))
    course(f,a,b,0,z,[[0,.024,.68],[.031,.024,.83],[.046,.018,.90],[.125,.018,.94],[.14,0,1.05]],color)
    course(f,a,b,.69,z,[[0,0,.68],[.018,.024,.86],[.041,.032,1.03],[.052,.04,1.1],[.071,.04,1.15],[.083,0,1.1]],color)
  }
  const count = Math.max(1, Math.round((right - left) / 1.34)), step = (right - left) / count
  for (let i = 0; i < count; i++) panel(f,left + i * step + .075,left + (i + 1) * step - .075,.199,.624,z + .007,color)
}

export function wallSection(room: Chamber, side: Wall, closed: Set<Wall>, plaster: THREE.Material, joinery: THREE.Material, timber: THREE.Material, contact: THREE.Material, overview: boolean) {
  const width = side === 'east' || side === 'west' ? room.depth : room.width
  const opening = openingFor(room,side,closed,width)
  const face = plasterField(room,side,width,opening,plaster)
  const detail = new Faces()
  const half = width / 2 + .067
  if (opening && !opening.window) {
    dado(detail,-half,opening.center - opening.radius - .16,room.dado)
    dado(detail,opening.center + opening.radius + .16,half,room.dado)
  } else dado(detail,-half,half,room.dado)
  if (opening) architrave(detail,opening,room.name === 'gallery')
  const sash = new Faces()
  const glazing = opening?.window ? timberSash(sash,opening) : undefined
  // A picture rail and shadowed frieze run continuously over the arched openings.
  course(detail,-half,half,room.spring - .227,plasterZ,[[0,0,.76],[.011,.024,.88],[.031,.034,1.09],[.044,.027,1.03],[.055,.009,.96]],0xd7cab3)
  cellRect(detail,-half,room.spring - .172,half,room.spring,plasterZ+.005,tint(0xd9d1be))
  if (overview) course(detail,-half,half,room.spring,plasterZ,[[0,-.03,.86],[.02,.105,.95],[.046,.105,1.05],[.046,-.16,1.03]],0xc9bfaa)
  const group = new THREE.Group()
  const lantern = lightwell(room)
  function mouldingLight(x: number,y: number,depth: number) {
    const wx = side === 'north' ? x : side === 'south' ? -x : (side === 'east' ? 1 : -1) * (room.width/2-depth)
    const wz = side === 'west' ? -x : side === 'east' ? x : (side === 'south' ? 1 : -1) * (room.depth/2-depth)
    const corner = .15 * Math.exp(-Math.max(0,width/2-Math.abs(x))/.27)
    const floorContact = .19 * Math.exp(-y/.081)
    const window = windowLight(room,wx,y,wz)
    const roof = daylight(wx,y,wz,lantern)
    let sillShade = 0
    if (opening?.window && y <= opening.bottom-.10) {
      const edge = Math.abs(x-opening.center)-opening.radius
      sillShade = .37 * (1-THREE.MathUtils.smoothstep(edge,.07,.22)) * Math.exp(-(opening.bottom-.10-y)/.085)
    }
    return .98 - corner - floorContact - sillShade + .26 * window + .17 * roof
  }
  group.add(face,detail.mesh(joinery,mouldingLight))
  if (opening && !overview) group.add(openingShadow(opening,contact))
  if (glazing && opening) {
    const stone = new Faces()
    limestoneSill(stone,opening)
    sashCatch(sash,opening)
    group.add(stone.mesh(plaster,mouldingLight),sash.mesh(timber,mouldingLight))
  }
  group.rotation.y = wallAngle[side]
  group.position.set(room.cx + (side === 'east' ? room.width / 2 : side === 'west' ? -room.width / 2 : 0), 0,
    room.cz + (side === 'south' ? room.depth / 2 : side === 'north' ? -room.depth / 2 : 0))
  let probe
  if (glazing && opening && !overview) {
    probe = interiorGlass(group,glazing.outline,glazing.middle,room.name === 'south')
    windowApron(group, opening.center, width, joinery)
  }
  return { group, face, opening, probe }
}
