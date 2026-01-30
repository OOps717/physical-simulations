export default class SkyTexture {
  constructor(gl, options) {
    this.gl = gl;
    this.urls = options.urls;
    this.shaderProgram = options.shaderProgram;

    this.textureLocation = gl.getUniformLocation(
      options.shaderProgram,
      "uTexture",
    );
    this.texture = this.loadTexture(this.gl, this.urls);
  }

  loadTexture(gl, urls) {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, texture);

    const faceInfos = [
      { target: gl.TEXTURE_CUBE_MAP_POSITIVE_X, url: urls[0] },
      { target: gl.TEXTURE_CUBE_MAP_NEGATIVE_X, url: urls[1] },
      { target: gl.TEXTURE_CUBE_MAP_POSITIVE_Y, url: urls[2] },
      { target: gl.TEXTURE_CUBE_MAP_NEGATIVE_Y, url: urls[3] },
      { target: gl.TEXTURE_CUBE_MAP_POSITIVE_Z, url: urls[4] },
      { target: gl.TEXTURE_CUBE_MAP_NEGATIVE_Z, url: urls[5] },
    ];
    let count = 0;
    let isMipMap = true;
    faceInfos.forEach((faceInfo, i) => {
      const { target, url } = faceInfo;
      let img = this.loadIMG(this.gl, url, target, texture);
      if (!(this.isPowerOf2(img.width) && this.isPowerOf2(img.height))) {
        isMipMap = false;
      }
      count += 1;
    });
    console.log(count);
    if (count === 6) {
      if (isMipMap) {
        gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
        gl.texParameteri(
          gl.TEXTURE_CUBE_MAP,
          gl.TEXTURE_MIN_FILTER,
          gl.NEAREST,
        );
      } else {
        gl.texParameteri(
          gl.TEXTURE_CUBE_MAP,
          gl.TEXTURE_MIN_FILTER,
          gl.NEAREST,
        );
        gl.texParameteri(
          gl.TEXTURE_CUBE_MAP,
          gl.TEXTURE_WRAP_S,
          gl.CLAMP_TO_EDGE,
        );
        gl.texParameteri(
          gl.TEXTURE_CUBE_MAP,
          gl.TEXTURE_WRAP_T,
          gl.CLAMP_TO_EDGE,
        );
      }
      gl.texParameteri(
        gl.TEXTURE_CUBE_MAP,
        gl.TEXTURE_WRAP_S,
        gl.CLAMP_TO_EDGE,
      );
      gl.texParameteri(
        gl.TEXTURE_CUBE_MAP,
        gl.TEXTURE_WRAP_T,
        gl.CLAMP_TO_EDGE,
      );
    }
    return texture;
  }

  isPowerOf2(value) {
    return (value & (value - 1)) === 0;
  }

  generateFace(ctx, faceColor, textColor, text) {
    const { width, height } = ctx.canvas;
    ctx.fillStyle = faceColor;
    ctx.fillRect(0, 0, width, height);
    ctx.font = `${width * 0.7}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = textColor;
    ctx.fillText(text, width / 2, height / 2);
  }

  bind() {
    this.gl.uniform1i(this.textureLocation, 0);
  }

  loadIMG(gl, url, target, tex) {
    const pixel = new Uint8Array([0, 0, 255, 255]); // bleu opaque
    gl.texImage2D(
      target,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      pixel,
    );
    let img = new Image();
    img.crossOrigin = "Anonymous";
    img.onload = function () {
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, tex);
      try {
        gl.texImage2D(target, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      } catch (e) {
        console.log(e);
        return;
      }
    };
    img.src = url;
    return img;
  }
}
