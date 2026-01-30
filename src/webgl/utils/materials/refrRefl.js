import { vsRefract } from "../shaders/vertexShaders.js";
import { fsRefract } from "../shaders/fragmentShaders.js";
import { initShaderProgram } from "../index.js"

export default class Material {
  constructor(gl, options)
  {
    this.gl = gl
    this.ior       = options.ior || 1.13;

    this.cubeFBO = new CubeFramebuffer(256, true)
    

    this.shaderProgram = initShaderProgram(gl, vsRefract, fsRefract)
    this.gl.useProgram(this.shaderProgram)
    this.gl.uniform1f(this.gl.getUniformLocation(this.shaderProgram, "uIOR"), this.ior);
  }

}


class CubeMapTexture{
  constructor(gl, options) {
    this.gl = gl
    this.urls = options.urls
    this.shaderProgram = options.shaderProgram
    
    // this.textureLocation = gl.getUniformLocation(options.shaderProgram, "uTexture");

    this.maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    this.maxCubeMapSize = gl.getParameter(
        gl.MAX_CUBE_MAP_TEXTURE_SIZE);
    
    this.db = { };


    this.texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE7);
    
    // TODO(gman): make this global.
    this.faceTargets = [
      gl.TEXTURE_CUBE_MAP_POSITIVE_X,
      gl.TEXTURE_CUBE_MAP_NEGATIVE_X,
      gl.TEXTURE_CUBE_MAP_POSITIVE_Y,
      gl.TEXTURE_CUBE_MAP_NEGATIVE_Y,
      gl.TEXTURE_CUBE_MAP_POSITIVE_Z,
      gl.TEXTURE_CUBE_MAP_NEGATIVE_Z];
      
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, this.texture);

    this.setParameter(gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    this.setParameter(gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    this.setParameter(gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.faces = [];

    this.numUrls = 0;
    this.size = options.size;
    
    this.uploadTextures();
  }

  loaded = function() {
    for (var ff = 0; ff < this.faces.length; ++ff) {
      if (!this.faces[ff].loaded) {
        return false;
      }
    }
    return true;
  };

  clampToMaxSize = function(element, maxSize) {
    if (element.width <= maxSize && element.height <= maxSize) {
      return element;
    }
    var maxDimension = Math.max(element.width, element.height);
    var newWidth = Math.floor(element.width * maxSize / maxDimension);
    var newHeight = Math.floor(element.height * maxSize / maxDimension);
  
    var canvas = document.createElement('canvas');
    canvas.width = newWidth;
    canvas.height = newHeight;
    var ctx = canvas.getContext("2d");
    ctx.drawImage(
        element,
        0, 0, element.width, element.height,
        0, 0, newWidth, newHeight);
    return canvas;
  };

  uploadTextures = function() {
    var allFacesLoaded = this.loaded();
    var faceTargets = this.faceTargets;
    for (var faceIndex = 0; faceIndex < 6; ++faceIndex) {
      var target = faceTargets[faceIndex];
      var pixel = new Uint8Array([100,100,255,255]);
      this.gl.texImage2D(target, 0, this.gl.RGBA, 1, 1, 0, this.gl.RGBA, this.gl.UNSIGNED_BYTE, pixel);

    }
  };

  recoverFromLostContext (){
    this.texture = this.gl.createTexture();
    this.gl.bindTexture(this.target, this.texture);
    for (var pname in this.params) {
      this.gl.texParameteri(this.target, pname, this.params[pname]);
    }
    this.uploadTextures();
  }

  updateTexture = function(faceIndex) {
    // mark the face as loaded
    var face = this.faces[faceIndex];
    face.loaded = true;
    // If all 6 faces are loaded then upload to GPU.
    var loaded = this.loaded();
    if (loaded) {
      this.uploadTextures();
    }
  };

  bindToUnit = function(unit) {
    this.gl.activeTexture(this.gl.TEXTURE0 + unit);
    this.gl.bindTexture(this.gl.TEXTURE_CUBE_MAP, this.texture);
  };
}

class CubeFramebuffer{
  constructor(size, opt_depth)
  {
    this.size = size;
    this.depth = opt_depth;
    this.recoverFromLostContext();
  }

  bind(gl, face) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffers[face]);
    gl.viewport(0, 0, this.size, this.size);
  }

  unbind(gl) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(
        0, 0,
        gl.drawingBufferWidth || gl.canvas.width,
        gl.drawingBufferHeight || gl.canvas.height);
  }

  recoverFromLostContext (gl) {
    var tex = new CubeMapTexture(this.size);
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, tex.texture);
    for (let ff = 0; ff < 6; ++ff) {
      gl.texImage2D(tex.faceTargets[ff],
                    0,                 // level
                    gl.RGBA,           // internalFormat
                    this.size,         // width
                    this.size,         // height
                    0,                 // border
                    gl.RGBA,           // format
                    gl.UNSIGNED_BYTE,  // type
                    null);             // data
    }
    if (this.depth) {
      var db = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, db);
      gl.renderbufferStorage(
          gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, this.size, this.size);
    }
    this.framebuffers = [];
    for (let ff = 0; ff < 6; ++ff) {
      var fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(
          gl.FRAMEBUFFER,
          gl.COLOR_ATTACHMENT0,
          tex.faceTargets[ff],
          tex.texture,
          0);
      if (this.depth) {
        gl.framebufferRenderbuffer(
            gl.FRAMEBUFFER,
            gl.DEPTH_ATTACHMENT,
            gl.RENDERBUFFER,
            db);
      }
      var status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
      if (status !== gl.FRAMEBUFFER_COMPLETE) {
        console.log("gl.checkFramebufferStatus() error");
      }
      this.framebuffers.push(fb);
    }
    gl.bindRenderbuffer(gl.RENDERBUFFER, null);
    this.texture = tex;
  }
  
}

CubeFramebuffer.prototype.recoverFromLostContext = function(gl) {
  var tex = new CubeMapTexture(this.size);
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, tex.texture);
  tex.setParameter(gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  tex.setParameter(gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  tex.setParameter(gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  tex.setParameter(gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  for (var ff = 0; ff < 6; ++ff) {
    gl.texImage2D(tex.faceTargets[ff],
                  0,                 // level
                  gl.RGBA,           // internalFormat
                  this.size,         // width
                  this.size,         // height
                  0,                 // border
                  gl.RGBA,           // format
                  gl.UNSIGNED_BYTE,  // type
                  null);             // data
  }
  if (this.depth) {
    var db = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, db);
    gl.renderbufferStorage(
        gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, this.size, this.size);
  }
  this.framebuffers = [];
  for (var ff = 0; ff < 6; ++ff) {
    var fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        tex.faceTargets[ff],
        tex.texture,
        0);
    if (this.depth) {
      gl.framebufferRenderbuffer(
          gl.FRAMEBUFFER,
          gl.DEPTH_ATTACHMENT,
          gl.RENDERBUFFER,
          db);
    }
    var status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    if (status !== gl.FRAMEBUFFER_COMPLETE) {
      console.log("gl.checkFramebufferStatus() error");
    }
    this.framebuffers.push(fb);
  }
  gl.bindRenderbuffer(gl.RENDERBUFFER, null);
  this.texture = tex;
};