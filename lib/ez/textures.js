// pine bark and needles only, loaded from files beside the page instead of being bundled
import * as THREE from 'three';
const tl = new THREE.TextureLoader(), load = (f, srgb) => { const t = tl.load('assets/ez/' + f); t.premultiplyAlpha = true; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
const bark = { ao: load('pine_ao_1k.jpg'), color: load('pine_color_1k.jpg', true), normal: load('pine_normal_1k.jpg'), roughness: load('pine_roughness_1k.jpg') }, leaves = load('pine_color.png', true);
export function getBarkTexture(type, kind, scale = { x: 1, y: 1 }) { const t = bark[kind]; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.x = scale.x; t.repeat.y = 1 / scale.y; return t; }
export function getLeafTexture() { return leaves; }
