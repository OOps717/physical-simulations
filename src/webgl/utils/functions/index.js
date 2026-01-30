function getRandomNumberBetween (min,max)
{
  return Math.random()*(max-min)+min;
}

function range(start, stop, step) {

  if ((step > 0 && start >= stop) || (step < 0 && start <= stop)) {
      return [];
  }

  var result = [];
  for (var i = start; step > 0 ? i <= stop : i >= stop; i += step) {
      result.push(i);
  }

  return result;
}

function getImageData( image ) {
  var canvas = document.createElement( 'canvas' );
  canvas.width = image.width;
  canvas.height = image.height;
  var context = canvas.getContext( '2d' );
  context.drawImage( image, 0, 0 );
  return context.getImageData( 0, 0, image.width, image.height );
}

function getPixelGray( imagedata, x, y ) {
  var position = ( x + imagedata.width * y ) * 4, data = imagedata.data;
  return data[position]/255 ;
}

function normalizeAngle(angle) {
  if (angle < 0) {
      return 2*Math.PI - (Math.abs(angle) % 2*Math.PI);
  }
  return angle % 2*Math.PI;
}

function round(value, precision) {
  var multiplier = Math.pow(10, precision || 0);
  return Math.round(value * multiplier) / multiplier;
}

function getPixel( imagedata, x, y ) {
  var position = ( x + imagedata.width * y ) * 4, data = imagedata.data;
  return { r: data[ position ], g: data[ position + 1 ], b: data[ position + 2 ], a: data[ position + 3 ] };

}

/**
 * Quaternion to Euler conversion
 * 
 * Input: quaternion
 * 
 * Return values:
 * phi - rotation on x axis (roll)
 * theta - rotation on y axis (pitch)
 * psi - rotation on z axis (yaw)
*/
function quaternionToEuler(x,y,z,w)
{
  let t0 = 2.0 * (w * x + y * z)
  let t1 = 1.0 - 2.0 * (x * x + y * y)
  let phi = Math.atan2(t0, t1)  // roll

  let t2 = 2.0 * (w * y - z * x)
  t2 = t2 > +1.0 ? t2 + 1.0 : t2
  t2 = t2 < -1.0 ? t2 - 1.0 : t2
  let theta = Math.asin(t2)  // pitch

  let t3 = +2.0 * (w * z + x * y)
  let t4 = +1.0 - 2.0 * (y * y + z * z)

  let psi = Math.atan(t3, t4)  // yaw

  return {x: phi, y: theta, z: psi}
}

/**
 * Euler to Quaternion conversion
 * 
 * Input: euler rotation
 * 
 * Return values:
 * i - rotation on x axis
 * j - rotation on y axis
 * k - rotation on z axis
 * w - real part
*/
function eulerToQuaternion (phi,theta,psi) 
{
  let yaw = psi
  let pitch = theta
  let roll = phi

  let qx = Math.sin(roll/2) * Math.cos(pitch/2) * Math.cos(yaw/2) - Math.cos(roll/2) * Math.sin(pitch/2) * Math.sin(yaw/2)
  let qy = Math.cos(roll/2) * Math.sin(pitch/2) * Math.cos(yaw/2) + Math.sin(roll/2) * Math.cos(pitch/2) * Math.sin(yaw/2)
  let qz = Math.cos(roll/2) * Math.cos(pitch/2) * Math.sin(yaw/2) - Math.sin(roll/2) * Math.sin(pitch/2) * Math.cos(yaw/2)
  let qw = Math.cos(roll/2) * Math.cos(pitch/2) * Math.cos(yaw/2) + Math.sin(roll/2) * Math.sin(pitch/2) * Math.sin(yaw/2)
  
  return {i: qx, j: qy, k: qz, w: qw}
}


function rotateVectorByQuat (qw, qx, qy, qz, v) {

  var vx = v[0];
  var vy = v[1];
  var vz = v[2];

  // t = 2q x v
  var tx = 2 * (qy * vz - qz * vy);
  var ty = 2 * (qz * vx - qx * vz);
  var tz = 2 * (qx * vy - qy * vx);

  // v + w t + q x t
  return [
    vx + qw * tx + qy * tz - qz * ty,
    vy + qw * ty + qz * tx - qx * tz, // 0 + 0.92*2*(0 * 0 - 0.38 * 1) +
    vz + qw * tz + qx * ty - qy * tx];
}

export {getRandomNumberBetween, 
        range, 
        getImageData, 
        getPixel,
        getPixelGray,
        quaternionToEuler,
        eulerToQuaternion,
        rotateVectorByQuat}