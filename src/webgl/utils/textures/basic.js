export default class Texture {
  constructor(gl, options) {
    this.gl = gl;
    this.url = options.url;
    this.texCoord = options.texCoord;
    this.shaderProgram = options.shaderProgram;

    this.wrapS = options.wrapS || gl.CLAMP_TO_EDGE;
    this.wrapT = options.wrapT || gl.CLAMP_TO_EDGE;
    this.texture = this.loadTexture(this.gl, this.url, this.wrapS, this.wrapT);
  }

  loadTexture(gl, url, wrapS, wrapT) {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    const level = 0;
    const internalFormat = gl.RGBA;
    const srcFormat = gl.RGBA;
    const srcType = gl.UNSIGNED_BYTE;

    const image = new Image();
    image.crossOrigin = "Anonymous";
    image.isPowerOf2 = this.isPowerOf2;
    image.onload = function () {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        level,
        internalFormat,
        srcFormat,
        srcType,
        image,
      );

      if (this.isPowerOf2(image.width) && this.isPowerOf2(image.height)) {
        // Yes, it's a power of 2. Generate mips.
        gl.generateMipmap(gl.TEXTURE_2D);
      } else {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapT);
      }
    };
    image.src = url;

    return texture;
  }

  isPowerOf2(value) {
    return (value & (value - 1)) == 0;
  }

  bind() {
    this.gl.activeTexture(this.gl.TEXTURE0);
    this.gl.bindTexture(this.gl.TEXTURE_2D, this.texture);
    this.gl.uniform1i(
      this.gl.getUniformLocation(this.shaderProgram, "uSampler"),
      0,
    );
  }
}
