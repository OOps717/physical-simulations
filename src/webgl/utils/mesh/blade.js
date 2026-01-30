import Mesh from "./mesh.js";
// import {range} from "../functions/index.js"

export default class Blade extends Mesh {
  constructor(gl, options) {
    let colors = options.colors || [0.1, 0.2, 0.8, 1.0];
    var heightMax = options.heightMax || 10.0;
    var widthMin = options.widthMin || 1.6;
    var widthMax = options.widthMax || 6.4;
    var depthMin = options.depthMin || 0.2;
    var depthMax = options.depthMax || 2.0;
    var partsQty = options.partsQty || 25;
    var points = options.points || 200;
    var thetaExtMax = options.thetaExtMax || 0;

    var positions = [];
    var indices = [];

    var s = 0;
    var c = range(widthMin, widthMax, (widthMax - widthMin) / partsQty).slice(
      0,
      partsQty + 1,
    );
    var t = range(depthMin, depthMax, (depthMax - depthMin) / partsQty).slice(
      0,
      partsQty + 1,
    );
    var heights = range(0, heightMax, heightMax / partsQty).slice(
      0,
      partsQty + 1,
    );

    if (thetaExtMax === 0) {
      thetaExtMax = 0.00001;
    }

    var thetaExt = range(0, thetaExtMax, thetaExtMax / partsQty).slice(
      0,
      partsQty + 1,
    );

    s = createProfile(
      c[0],
      t[0],
      heights[0],
      thetaExt[0],
      points,
      positions,
      indices,
      s,
    );
    for (var i = 0; i < partsQty; i++) {
      s = glueProfiles(
        c[i],
        c[i + 1],
        t[i],
        t[i + 1],
        heights[i],
        heights[i + 1],
        thetaExt[i],
        thetaExt[i + 1],
        points,
        positions,
        indices,
        s,
      );
    }
    s = createProfile(
      c[c.length - 1],
      t[t.length - 1],
      heights[heights.length - 1],
      thetaExt[thetaExt.length - 1],
      points,
      positions,
      indices,
      s,
    );

    super(gl, {
      colors: colors,
      positions: positions,
      indices: indices,
      textureCoordinates: [],
      ...options,
    });

    this.widthScale = options.widthScale || 1;
    this.heightScale = options.heightScale || 1;
    this.depthScale = options.depthScale || 1;
    this.scale([this.widthScale, this.heightScale, this.depthScale]);
  }
}

function createProfile(c, t, Z, tournage1, points, positions, indices, s) {
  var step = c / (points - 1);
  var x = range(0, c, step);
  var y = calculProfil(x, c, t);
  var z = Array(x.length).fill(Z);
  var a = [];
  var axis = [];
  for (let i = 0; i < x.length; i++) {
    var p = reflection_of_point([x[i], 0], [0, 0], [c, 0]);
    p = rotate_point(0, 0, tournage1, [p[0], p[1]]);
    axis.push([Number(p[0].toFixed(10)), Number(p[1].toFixed(10))]);

    p = reflection_of_point([x[i], y[i]], [0, 0], [c, 0]);
    p = rotate_point(0, 0, tournage1, [p[0], p[1]]);
    a.push([Number(p[0].toFixed(10)), Number(p[1].toFixed(10))]);

    p = rotate_point(0, 0, tournage1, [x[i], y[i]]);
    x[i] = Number(p[0].toFixed(10));
    y[i] = Number(p[1].toFixed(10));
  }

  for (var i = 0; i < x.length - 1; i++) {
    positions.push(axis[i][0], axis[i][1], z[i]);
    positions.push(x[i], y[i], z[i]);
    positions.push(axis[i + 1][0], axis[i + 1][1], z[i + 1]);
    positions.push(axis[i + 1][0], axis[i + 1][1], z[i + 1]);
    positions.push(x[i], y[i], z[i]);
    positions.push(x[i + 1], y[i + 1], z[i + 1]);
    indices.push(s);
    indices.push(s + 1);
    indices.push(s + 2);
    indices.push(s + 3);
    indices.push(s + 4);
    indices.push(s + 5);
    s += 6;

    positions.push(axis[i + 1][0], axis[i + 1][1], z[i + 1]);
    positions.push(a[i][0], a[i][1], z[i]);
    positions.push(axis[i][0], axis[i][1], z[i]);
    positions.push(a[i + 1][0], a[i + 1][1], z[i + 1]);
    positions.push(a[i][0], a[i][1], z[i]);
    positions.push(axis[i + 1][0], axis[i + 1][1], z[i + 1]);
    indices.push(s);
    indices.push(s + 1);
    indices.push(s + 2);
    indices.push(s + 3);
    indices.push(s + 4);
    indices.push(s + 5);
    s += 6;

    // Another side
    positions.push(axis[i + 1][0], axis[i + 1][1], z[i + 1]);
    positions.push(x[i], y[i], z[i]);
    positions.push(axis[i][0], axis[i][1], z[i]);
    positions.push(x[i + 1], y[i + 1], z[i + 1]);
    positions.push(x[i], y[i], z[i]);
    positions.push(axis[i + 1][0], axis[i + 1][1], z[i + 1]);
    indices.push(s);
    indices.push(s + 1);
    indices.push(s + 2);
    indices.push(s + 3);
    indices.push(s + 4);
    indices.push(s + 5);
    s += 6;

    positions.push(axis[i][0], axis[i][1], z[i]);
    positions.push(a[i][0], a[i][1], z[i]);
    positions.push(axis[i + 1][0], axis[i + 1][1], z[i + 1]);
    positions.push(axis[i + 1][0], axis[i + 1][1], z[i + 1]);
    positions.push(a[i][0], a[i][1], z[i]);
    positions.push(a[i + 1][0], a[i + 1][1], z[i + 1]);
    indices.push(s);
    indices.push(s + 1);
    indices.push(s + 2);
    indices.push(s + 3);
    indices.push(s + 4);
    indices.push(s + 5);
    s += 6;
  }

  return s;
}

function glueProfiles(
  c1,
  c2,
  t1,
  t2,
  Z1,
  Z2,
  tournage1,
  tournage2,
  points,
  positions,
  indices,
  s,
) {
  var step = c1 / (points - 1);
  var x = range(0, c1, step);
  var y = calculProfil(x, c1, t1);
  var z = Array(x.length).fill(Z1);
  var a = [];
  for (let i = 0; i < x.length; i++) {
    let p = reflection_of_point([x[i], y[i]], [0, 0], [c1, 0]);
    p = rotate_point(0, 0, tournage1, [p[0], p[1]]);
    a.push([Number(p[0].toFixed(10)), Number(p[1].toFixed(10))]);
    p = rotate_point(0, 0, tournage1, [x[i], y[i]]);
    x[i] = Number(p[0].toFixed(10));
    y[i] = Number(p[1].toFixed(10));
  }

  step = c2 / (points - 1);
  var x1 = range(0, c2, step).slice(0, x.length);
  var y1 = calculProfil(x1, c2, t2);
  var b = [];
  var z1 = Array(x1.length).fill(Z2);
  for (let i = 0; i < x1.length; i++) {
    let p = reflection_of_point([x1[i], y1[i]], [0, 0], [c2, 0]);
    p = rotate_point(0, 0, tournage2, [p[0], p[1]]);
    b.push([Number(p[0].toFixed(10)), Number(p[1].toFixed(10))]);
    p = rotate_point(0, 0, tournage2, [x1[i], y1[i]]);
    x1[i] = Number(p[0].toFixed(10));
    y1[i] = Number(p[1].toFixed(10));
  }

  for (var i = 0; i < points; i++) {
    if (i === points - 1) {
      positions.push(x[i], y[i], z[i]);
      positions.push(b[i][0], b[i][1], z1[i]);
      positions.push(x1[i], y1[i], z1[i]);
      positions.push(b[i][0], b[i][1], z1[i]);
      positions.push(x[i], y[i], z[i]);
      positions.push(a[i][0], a[i][1], z[i]);
      indices.push(s);
      indices.push(s + 2);
      indices.push(s + 1);
      indices.push(s + 3);
      indices.push(s + 5);
      indices.push(s + 4);
      s += 6;
    } else {
      positions.push(x1[i], y1[i], z1[i]);
      positions.push(x[i], y[i], z[i]);
      positions.push(x[i + 1], y[i + 1], z[i + 1]);
      positions.push(x1[i], y1[i], z1[i]);
      positions.push(x[i + 1], y[i + 1], z[i + 1]);
      positions.push(x1[i + 1], y1[i + 1], z1[i + 1]);
      indices.push(s);
      indices.push(s + 2);
      indices.push(s + 1);
      indices.push(s + 3);
      indices.push(s + 5);
      indices.push(s + 4);

      // another side

      positions.push(a[i + 1][0], a[i + 1][1], z[i + 1]);
      positions.push(a[i][0], a[i][1], z[i]);
      positions.push(b[i][0], b[i][1], z1[i]);
      positions.push(b[i + 1][0], b[i + 1][1], z1[i + 1]);
      positions.push(a[i + 1][0], a[i + 1][1], z[i + 1]);
      positions.push(b[i][0], b[i][1], z1[i]);

      indices.push(s + 6);
      indices.push(s + 8);
      indices.push(s + 7);
      indices.push(s + 9);
      indices.push(s + 11);
      indices.push(s + 10);

      s += 12;
    }
  }
  return s;
}

function calculProfil(xPositions, c, t) {
  var yPostions = [];
  var x_qty = xPositions.length;
  for (var i = 0; i < x_qty; i++) {
    var y_t =
      (t / 0.2) *
      (0.2969 * Math.sqrt(xPositions[i] / c) -
        0.126 * (xPositions[i] / c) -
        0.3516 * Math.pow(xPositions[i] / c, 2) +
        0.2843 * Math.pow(xPositions[i] / c, 3) -
        0.1015 * Math.pow(xPositions[i] / c, 4));
    yPostions.push(y_t);
    xPositions[i] -= c / 2;
  }
  return yPostions;
}

function range(start, stop, step) {
  if ((step > 0 && start >= stop) || (step < 0 && start <= stop)) {
    return [];
  }

  var result = [];
  for (var i = start; step > 0 ? i < stop : i > stop; i += step) {
    result.push(i);
  }
  result.push(stop);

  return result;
}

function rotate_point(cx, cy, angle, p) {
  var s = Math.sin(angle);
  var c = Math.cos(angle);

  // translate point back to origin:
  p[0] -= cx;
  p[1] -= cy;

  // rotate point
  var xnew = p[0] * c - p[1] * s;
  var ynew = p[0] * s + p[1] * c;

  // translate point back:
  p[0] = xnew + cx;
  p[1] = ynew + cy;
  return p;
}

function reflection_of_point(p_0, q_i, q_j) {
  var a = q_i[1] - q_j[1];
  var b = q_j[0] - q_i[0];
  var c = -(a * q_i[0] + b * q_i[1]);

  var x =
    ((Math.pow(b, 2) - Math.pow(a, 2)) * p_0[0] -
      2 * a * b * p_0[1] -
      2 * c * a) /
    (Math.pow(b, 2) + Math.pow(a, 2));
  var y =
    (-2 * a * b * p_0[0] +
      (Math.pow(a, 2) - Math.pow(b, 2)) * p_0[1] -
      2 * c * b) /
    (Math.pow(b, 2) + Math.pow(a, 2));

  return [x, y];
}
