#include <common>
#include <uv_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <normal_pars_vertex>
// #include <morphnormal_pars_vertex>

varying vec3 vPos;
varying vec3 vNrm;
varying vec2 vUv;

void main() {
  vUv = uv;

  // normals (morph + skin)
  #include <beginnormal_vertex>
  #include <morphnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>

  // positions (morph + skin)
  #include <begin_vertex>
  #include <morphtarget_vertex>
  #include <skinning_vertex>

  // 'transformed' is now the DEFORMED position in object space
  vPos = transformed;
  vNrm = normalize(objectNormal);

  #include <project_vertex>
}
