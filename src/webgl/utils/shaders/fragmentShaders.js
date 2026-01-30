export const fsBase = `#version 300 es
precision highp float;

uniform vec4 uColor;
out vec4 fragColor;

void main() {
  fragColor = vec4(uColor.rgb, uColor.a);
}
`;

export const fsInstance = `#version 300 es
precision highp float;

in vec4 v_color;
out vec4 fragColor;

void main() {

  fragColor = v_color;
}
`;

export const fsLight = `#version 300 es
precision highp float;
in highp vec4 vColor;
in highp vec3 vLighting;
in highp float vShadowLight;

uniform vec4 uColor;
uniform bool uVertexColorCheck;

out vec4 fragColor;

void main() {
  if (uVertexColorCheck)
  {
    fragColor = vec4(vColor.rgb * vLighting, vColor.a);
  }
  else
  {
    fragColor = vec4(uColor.rgb * vLighting * vShadowLight, uColor.a);
  }
}
`;

export const fsTexture = `#version 300 es
precision highp float;
in highp vec2 vTextureCoord;

uniform sampler2D uSampler;

out vec4 fragColor;

void main() {
  fragColor = texture(uSampler, vTextureCoord);
}
`;

export const fsLightTexture = `#version 300 es
precision highp float;

in highp vec2 vTextureCoord;
in highp vec3 vLighting;
in highp float vShadowLight;

uniform sampler2D uSampler;

out vec4 fragColor;

void main() {
  highp vec4 texColor = texture(uSampler, vTextureCoord);
  fragColor = vec4(texColor.rgb * vLighting * vShadowLight,texColor.a);
}
`;

export const fsSkybox = `#version 300 es
precision highp float;

in vec3 vNormal;

uniform samplerCube uTexture;

out vec4 fragColor;

void main() {
  fragColor = texture(uTexture, normalize(vNormal));
}
`;

export const fsShadowLight = `#version 300 es
precision highp float;

// Passed in from the vertex shader.
in vec2 vTextureCoord;
in vec4 vProjectedTexcoord;
in vec3 vNormal;

uniform sampler2D uSampler;
uniform sampler2D uProjectedTexture;
uniform vec3 uReverseLightDirection;

out vec4 fragColor;

void main() {
  vec3 normal = normalize(vNormal);

  float light = dot(normal, uReverseLightDirection);

  vec3 projectedTexcoord = vProjectedTexcoord.xyz / vProjectedTexcoord.w;
  float currentDepth = projectedTexcoord.z -0.006; // ... + bias which is -0.006 in this case

  bool inRange =
      projectedTexcoord.x >= 0.0 &&
      projectedTexcoord.x <= 1.0 &&
      projectedTexcoord.y >= 0.0 &&
      projectedTexcoord.y <= 1.0;

  // the 'r' channel has the depth values
  float projectedDepth = texture(uProjectedTexture, projectedTexcoord.xy).r;
  float shadowLight = (inRange && projectedDepth <= currentDepth) ? 0.0 : 1.0;

  vec4 texColor = texture(uSampler, vTextureCoord); //* u_colorMult;
  fragColor = vec4( texColor.rgb * light * shadowLight, texColor.a);
}
`;

export const fsPBR = `#version 300 es
precision highp float;

// Passed in from the vertex shader.
// in vec2 vTextureCoord;
// uniform sampler2D uSampler;

in vec3 vLighting;

uniform vec4 uColor;

out vec4 fragColor;

void main() {
  fragColor = vec4(uColor.rgb*vLighting, uColor.a);
}
`;

export const fsRefract = `#version 300 es
precision highp float;


in vec3  Reflect;
in vec3  Refract;
in float Ratio;


uniform samplerCube uTexture;

out vec4 fragColor;

void main() {
  vec3 refractColor = texture(uTexture, Refract).rgb;
  vec3 reflectColor = texture(uTexture, Reflect).rgb;

  fragColor = vec4(mix(refractColor, reflectColor, Ratio), 1.0);
  // fragColor = vec4(refractColor,1.0);

}
`;

export const fsShadow = `#version 300 es
precision highp float;

in vec4 vProjectedTexcoord;
in float vLighting;

uniform sampler2D uProjectedTexture;
uniform vec4 uColor;

out vec4 fragColor;

void main() {

  // Shadow part
  vec3 projectedTexcoord = vProjectedTexcoord.xyz / vProjectedTexcoord.w;
  float currentDepth = projectedTexcoord.z - 0.006;
  bool inRange =
      projectedTexcoord.x >= 0.0 &&
      projectedTexcoord.x <= 1.0 &&
      projectedTexcoord.y >= 0.0 &&
      projectedTexcoord.y <= 1.0;
  float projectedDepth = texture(uProjectedTexture, projectedTexcoord.xy).r;
  float shadowLight = (inRange && projectedDepth <= currentDepth) ? 0.0 : 1.0;
  
  fragColor = vec4( uColor.rgb * vLighting * shadowLight, uColor.a);

}
`;
