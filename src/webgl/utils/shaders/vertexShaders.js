export const vsBase = `#version 300 es
in vec4 aVertexPosition;

uniform mat4 uProjectionViewMatrix;
uniform mat4 uModelMatrix;

void main() {
  vec4 worldPosition = uModelMatrix * aVertexPosition;
  gl_Position = uProjectionViewMatrix * worldPosition;
}
`;

export const vsInstance = `#version 300 es
in vec4 aVertexPosition;
in vec4 aVertexColor;
in mat4 matrix;

uniform mat4 uProjectionViewMatrix;

out highp vec4 v_color;

void main() {
  // Multiply the position by the matrix.
  gl_Position = uProjectionViewMatrix * matrix * aVertexPosition;

  // Pass the vertex color to the fragment shader.
  v_color = aVertexColor;
}
`;

export const vsLight = `#version 300 es
in vec4 aVertexPosition;
in vec3 aVertexNormal;
in vec4 aVertexColor;

uniform mat4 uNormalMatrix;
uniform mat4 uProjectionViewMatrix;
uniform mat4 uModelMatrix;
uniform vec3 uDirectionalLight;
uniform vec3 uDirectionalColor;
uniform vec3 uAmbientLight;
uniform vec3 uEyePosition;
uniform vec3 uLightPosition;
uniform bool uSpecActive;
// uniform bool uVertexShadowCheck;
// uniform bool uTextureMatrix;

uniform bool uVertexShadowCheck;
uniform mat4 uTextureMatrix;
uniform sampler2D uProjectedTexture;

out highp float vShadowLight;
out vec4 vProjectedTexcoord;
out highp vec4 vColor;
out highp vec3 vLighting;

void main() {
  vec4 worldPosition = uModelMatrix * aVertexPosition;
  gl_Position = uProjectionViewMatrix * worldPosition;

  highp vec3 ambientLight = uAmbientLight;
  vec4 FragPos = uModelMatrix * aVertexPosition;

  highp vec4 transformedNormal = uNormalMatrix * vec4(normalize(aVertexNormal),1.0);
  
  float spec = 1.0;
  vec3 L = normalize(uLightPosition - FragPos.xyz);
  vec3 V = normalize(uEyePosition - FragPos.xyz);
  vec3 H = normalize(L + V);
  if(uSpecActive)
  { 
    spec = pow(max(dot(transformedNormal.xyz,H),0.0),12.0); // shininess is the last float
    highp vec3 specularLight = normalize(uDirectionalColor) * 12.0 * spec;
    vLighting = ambientLight + specularLight;
  }
  else
  {
    highp float directional = max(dot(transformedNormal.xyz, H), 0.0);
    highp vec3 directionalLightColor = normalize(uDirectionalColor);
    vLighting = ambientLight + (directionalLightColor * directional);
  }

  
  if (uVertexShadowCheck)
  {
    vec4 vProjectedTexcoord = uTextureMatrix * worldPosition;
    vec3 projectedTexcoord = vProjectedTexcoord.xyz / vProjectedTexcoord.w;
    float currentDepth = projectedTexcoord.z - 0.006;
    bool inRange =
        projectedTexcoord.x >= 0.0 &&
        projectedTexcoord.x <= 1.0 &&
        projectedTexcoord.y >= 0.0 &&
        projectedTexcoord.y <= 1.0;
    float projectedDepth = texture(uProjectedTexture, projectedTexcoord.xy).r;
    vShadowLight = (inRange && projectedDepth <= currentDepth) ? 0.0 : 1.0;
  }
  else
  {
    vShadowLight = 1.0;
  }

  vColor = aVertexColor;
}
`;

export const vsTexture = `#version 300 es
in vec4 aVertexPosition;
in vec2 aTextureCoord;

uniform mat4 uProjectionViewMatrix;
uniform mat4 uModelMatrix;

out highp vec2 vTextureCoord;

void main() {
  vec4 worldPosition = uModelMatrix * aVertexPosition;
  gl_Position = uProjectionViewMatrix * worldPosition;

  vTextureCoord = aTextureCoord;

  
}
`;

export const vsLightTexture = `#version 300 es
in vec4 aVertexPosition;
in vec3 aVertexNormal;
in vec2 aTextureCoord;

uniform mat4 uNormalMatrix;
uniform mat4 uProjectionViewMatrix;
uniform mat4 uModelMatrix;
uniform vec3 uDirectionalLight;
uniform vec3 uDirectionalColor;
uniform vec3 uAmbientLight;

uniform bool uVertexShadowCheck;
uniform mat4 uTextureMatrix;
uniform sampler2D uProjectedTexture;
out highp float vShadowLight;

out highp vec3 vLighting;
out highp vec2 vTextureCoord;

void main() {
  vec4 worldPosition = uModelMatrix * aVertexPosition;
  gl_Position = uProjectionViewMatrix * worldPosition;

  highp vec3 ambientLight = uAmbientLight;
  highp vec3 directionalLightColor = vec3(1, 1, 1);
  highp vec3 directionalVector = normalize(uDirectionalLight);

  highp vec4 transformedNormal = uNormalMatrix * vec4(aVertexNormal, 1.0);
  highp float directional = max(dot(transformedNormal.xyz, directionalVector), 0.0);
  
  vLighting = ambientLight + (directionalLightColor * directional);
  vTextureCoord = aTextureCoord;

  if (uVertexShadowCheck)
  {
    vec4 vProjectedTexcoord = uTextureMatrix * worldPosition;
    vec3 projectedTexcoord = vProjectedTexcoord.xyz / vProjectedTexcoord.w;
    float currentDepth = projectedTexcoord.z - 0.006;
    bool inRange =
        projectedTexcoord.x >= 0.0 &&
        projectedTexcoord.x <= 1.0 &&
        projectedTexcoord.y >= 0.0 &&
        projectedTexcoord.y <= 1.0;
    float projectedDepth = texture(uProjectedTexture, projectedTexcoord.xy).r;
    vShadowLight = (inRange && projectedDepth <= currentDepth) ? 0.0 : 1.0;
  }
  else
  {
    vShadowLight = 1.0;
  }

}
`;

export const vsSkybox = `#version 300 es
in vec4 aVertexPosition;

uniform mat4 uProjectionViewMatrix;
uniform mat4 uModelMatrix;

out vec3 vNormal;

void main() {
  vec4 worldPosition = uModelMatrix * aVertexPosition;
  gl_Position = uProjectionViewMatrix * worldPosition;

  vNormal = normalize(aVertexPosition.xyz);
}
`;

export const vsPBR = `#version 300 es
in vec4 aVertexPosition;
in vec3 aVertexNormal;
in vec4 aVertexColor;

uniform mat4 uNormalMatrix;
uniform mat4 uProjectionViewMatrix;
uniform mat4 uModelMatrix;
uniform vec3 uDirectionalColor;
uniform vec3 uAmbientLight;
uniform vec3 uEyePosition;
uniform vec3 uLightPosition;
uniform vec4 uColor;

uniform float uConstant;
uniform float uLinear;
uniform float uQuadratic;
uniform vec3 uAlbedo;
uniform float uAO;
uniform float uMetallic;
uniform float uRoughness;
uniform float uIOR;

out highp vec3 vLighting;

float chiGGX(float v)
{
  return v > 0.0 ? 1.0 : 0.0;
}

float DistributionGGX(vec3 N, vec3 H, float a)
{
  float a2     = a*a;
  float NdotH  = max(dot(N, H), 0.0);
  float NdotH2 = NdotH*NdotH;
	
  float nom    = a2 * chiGGX(NdotH);
  float denom  = (NdotH2 * (a2 - 1.0) + 1.0);
  denom        = 3.14159265359 * denom * denom;
  return nom / denom;
}

float GeometrySchlickGGX(float NdotV, float roughness)
{
    float r = (roughness + 1.0);
    float k = (r*r) / 8.0;

    float num   = NdotV;
    float denom = NdotV * (1.0 - k) + k;
	
    return num / denom;
}
float GeometrySmith(vec3 N, vec3 V, vec3 L, float roughness)
{
    float NdotV = max(dot(N, V), 0.0);
    float NdotL = max(dot(N, L), 0.0);
    float ggx2  = GeometrySchlickGGX(NdotV, roughness);
    float ggx1  = GeometrySchlickGGX(NdotL, roughness);
	
    return ggx1 * ggx2;
}

float PartialGeometryTermGGX(vec3 v, vec3 n, vec3 h, float alpha)
{
    float VoH2 = clamp(dot(v,h),0.0,1.0);
    float chi = VoH2 / clamp(dot(v,n),0.0,1.0) ;
    VoH2 = VoH2 * VoH2;
    float tan2 = (1.0 - VoH2)/VoH2;
    return (chi * 2.0) / ( 1.0 + sqrt( 1.0 + alpha * alpha * tan2 ) );
}

vec3 fresnelSchlick(vec3 F0, float cosTheta)
{
  return F0 + (1.0 - F0) * pow(1.0 - cosTheta, 5.0);
}

void main() {
  vec4 worldPosition = uModelMatrix * aVertexPosition;
  gl_Position = uProjectionViewMatrix * worldPosition;

  highp vec3 ambientLight = uAmbientLight;
  
  // constants    
  const float PI = 3.14159265359;

  vec3 FragPos = vec3(uModelMatrix * aVertexPosition);
  vec3 V = normalize(uEyePosition - FragPos.xyz);
  vec3 N = (uNormalMatrix * vec4(aVertexNormal, 1.0)).xyz;
  
  vec3 L = normalize(uLightPosition - FragPos.xyz);
  vec3 H = normalize(L + V);
  float dist = length(uLightPosition - FragPos.xyz);
  float attenuation = 1.0 / (uConstant + uLinear * dist + uQuadratic * (dist * dist));    
  vec3  radiance    = uDirectionalColor * attenuation;
  
  float NDF = DistributionGGX(N, H, uRoughness);      
  float G = GeometrySmith(N, V, L, uRoughness);

  vec3 F0 = vec3(abs((1.0 - uIOR) / (1.0 + uIOR)));
  F0 = F0 * F0;
  F0 = mix(F0, uAlbedo, uMetallic);
  vec3 F  = fresnelSchlick(F0, max(dot(H, V), 0.0));

  vec3 kS = F;
  vec3 kD = vec3(1.0) - kS;
  kD *= 1.0 - uMetallic;	

  float denominator = 4.0 * max(dot(N, V), 0.0) * max(dot(N, L), 0.0)  + 0.0001;
  vec3 numerator    = NDF * G * F;
  vec3 specular     = numerator / denominator;  

  float NdotL = max(dot(N, L), 0.0);  
  vec3 Lo = (kD * uAlbedo / PI + specular) * radiance * NdotL;
  
  vLighting = ambientLight*uAlbedo*uAO + Lo;
  vLighting = vLighting / (vLighting + vec3(1.0));
  vLighting = pow(vLighting, vec3(1.0/2.2)); 
}
`;

export const vsRefract = `#version 300 es
in vec4 aVertexPosition;
in vec3 aVertexNormal;

uniform vec3 uEyePosition;
uniform mat4 uNormalMatrix;
uniform mat4 uProjectionViewMatrix;
uniform mat4 uModelMatrix;

const float Eta = 0.06; // Ratio of indices of refraction
const float FresnelPower = 5.0;
const float F = ((1.0-Eta) * (1.0-Eta)) / ((1.0+Eta) * (1.0+Eta));

out vec3 Reflect;
out vec3 Refract;
out float Ratio;

void main() {
  vec4 worldPosition = uModelMatrix * aVertexPosition;
  gl_Position = uProjectionViewMatrix * worldPosition;

  vec3 FragPos = vec3(uModelMatrix * aVertexPosition);
  vec3 i = normalize(FragPos - uEyePosition);
  vec3 n = normalize((uNormalMatrix * vec4(aVertexNormal, 1.0)).xyz);
  
  Ratio   = F + (1.0 - F) * pow((1.0 - dot(-i, n)), FresnelPower);

  Refract = refract(i, n, Eta);
  Reflect = reflect(i, n);
}
`;

export const vsShadow = `#version 300 es
in vec4 aVertexPosition;
in vec3 aVertexNormal;

uniform mat4 uNormalMatrix;
uniform vec3 uEyePosition;
uniform vec3 uDirectionalLight;
uniform mat4 uProjectionViewMatrix;
uniform mat4 uModelMatrix;

uniform mat4 uTextureMatrix;


out vec4 vProjectedTexcoord;
out highp float vLighting;

void main() {

  vec4 worldPosition = uModelMatrix * aVertexPosition;
  gl_Position = uProjectionViewMatrix * worldPosition;
  
  vec3 normal = vec3(uNormalMatrix * vec4(normalize(aVertexNormal),1.0));
  
  vec3 L = normalize(uDirectionalLight);
  vec3 V = normalize(uEyePosition - worldPosition.xyz);
  vec3 H = normalize(L + V);
  
  highp float directional = max(dot(normal, H), 0.0);
  
  vLighting = directional;
  vProjectedTexcoord = uTextureMatrix * worldPosition;
}
`;
