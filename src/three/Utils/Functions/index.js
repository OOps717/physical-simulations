import * as THREE from "three"
import { vec3, mat4 } from 'gl-matrix'

function getRandomNumberBetween (min,max)
{
  return Math.random()*(max-min)+min;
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

function getImageData( image ) {
  var canvas = document.createElement( 'canvas' );
  canvas.width = image.width;
    canvas.height = image.height;
    var context = canvas.getContext( '2d' );
    context.drawImage( image, 0, 0 );
    return context.getImageData( 0, 0, image.width, image.height );
}

function getPixel( imagedata, x, y ) {
  var position = ( x + imagedata.width * y ) * 4, data = imagedata.data;
  return { r: data[ position ], g: data[ position + 1 ], b: data[ position + 2 ], a: data[ position + 3 ] };

}

// From examples THREE js
function mergeBufferAttributes( attributes ) {

  let TypedArray;
  let itemSize;
  let normalized;
  let arrayLength = 0;

  for ( let i = 0; i < attributes.length; ++ i ) {

    const attribute = attributes[ i ];

    if ( attribute.isInterleavedBufferAttribute ) {

      console.error( 'THREE.BufferGeometryUtils: .mergeBufferAttributes() failed. InterleavedBufferAttributes are not supported.' );
      return null;

    }

    if ( TypedArray === undefined ) TypedArray = attribute.array.constructor;

    if ( TypedArray !== attribute.array.constructor ) {

      console.error( 'THREE.BufferGeometryUtils: .mergeBufferAttributes() failed. THREE.BufferAttribute.array must be of consistent array types across matching attributes.' );
      return null;

    }

    if ( itemSize === undefined ) itemSize = attribute.itemSize;

    if ( itemSize !== attribute.itemSize ) {

      console.error( 'THREE.BufferGeometryUtils: .mergeBufferAttributes() failed. THREE.BufferAttribute.itemSize must be consistent across matching attributes.' );
      return null;

    }

    if ( normalized === undefined ) normalized = attribute.normalized;

    if ( normalized !== attribute.normalized ) {

      console.error( 'THREE.BufferGeometryUtils: .mergeBufferAttributes() failed. THREE.BufferAttribute.normalized must be consistent across matching attributes.' );
      return null;

    }

    arrayLength += attribute.array.length;

  }

  const array = new TypedArray( arrayLength );
  let offset = 0;

  for ( let i = 0; i < attributes.length; ++ i ) {

    array.set( attributes[ i ].array, offset );
    offset += attributes[ i ].array.length;

  }

  return new THREE.BufferAttribute( array, itemSize, normalized );

}
/**
* @param {Array<BufferAttribute>} attributes
* @return {Array<InterleavedBufferAttribute>}
*/


function interleaveAttributes( attributes ) {

  // Interleaves the provided attributes into an THREE.InterleavedBuffer and returns
  // a set of InterleavedBufferAttributes for each attribute
  let TypedArray;
  let arrayLength = 0;
  let stride = 0; // calculate the the length and type of the interleavedBuffer

  for ( let i = 0, l = attributes.length; i < l; ++ i ) {

    const attribute = attributes[ i ];
    if ( TypedArray === undefined ) TypedArray = attribute.array.constructor;

    if ( TypedArray !== attribute.array.constructor ) {

      console.error( 'AttributeBuffers of different types cannot be interleaved' );
      return null;

    }

    arrayLength += attribute.array.length;
    stride += attribute.itemSize;

  } // Create the set of buffer attributes


  const interleavedBuffer = new THREE.InterleavedBuffer( new TypedArray( arrayLength ), stride );
  let offset = 0;
  const res = [];
  const getters = [ 'getX', 'getY', 'getZ', 'getW' ];
  const setters = [ 'setX', 'setY', 'setZ', 'setW' ];

  for ( let j = 0, l = attributes.length; j < l; j ++ ) {

    const attribute = attributes[ j ];
    const itemSize = attribute.itemSize;
    const count = attribute.count;
    const iba = new THREE.InterleavedBufferAttribute( interleavedBuffer, itemSize, offset, attribute.normalized );
    res.push( iba );
    offset += itemSize; // Move the data for each attribute into the new interleavedBuffer
    // at the appropriate offset

    for ( let c = 0; c < count; c ++ ) {

      for ( let k = 0; k < itemSize; k ++ ) {

        iba[ setters[ k ] ]( c, attribute[ getters[ k ] ]( c ) );

      }

    }

  }
  return res;
}

function planarPointWithinTriangle(P, V1, V2, V3){
	let AB = [V2[0]-V1[0],V2[1]-V1[1]]
	let BC = [V3[0]-V2[0],V3[1]-V2[1]]
	let CA = [V1[0]-V3[0],V1[1]-V3[1]]
	let AP = [P[0]-V1[0],P[1]-V1[1]]
	let BP = [P[0]-V2[0],P[1]-V2[1]]
	let CP = [P[0]-V3[0],P[1]-V3[1]]

	let N1 = [AB[1],-AB[0]]
	let N2 = [BC[1],-BC[0]]
	let N3 = [CA[1],-CA[0]]
	
	let S1 = AP[0]*N1[0]+AP[1]*N1[1]
	let S2 = BP[0]*N2[0]+BP[1]*N2[1]
	let S3 = CP[0]*N3[0]+CP[1]*N3[1]

	let tolerance = 0.0001;

	if ((S1<0 && S2<0 && S3<0) ||
		(S1<tolerance && S2<0 && S3<0)||
		(S2<tolerance && S1<0 && S3<0)||
		(S3<tolerance && S1<0 && S2<0)){ // inside triangle
		return 1;	
	}
	else{
		return 0;
	}

}

// To complete
function delaunayTriangulate(points, numPoints){

  const arrayColumn = (arr, n) => arr.map(x => x[n]);
  
  let xmin = Math.min(arrayColumn(points, 0))
  let xmax = Math.max(arrayColumn(points, 0))
  let ymin = Math.min(arrayColumn(points, 1))
  let ymax = Math.max(arrayColumn(points, 1))

	// remap everything (preserving the aspect ratio) to between (0,0)-(1,1)
	let height = ymax-ymin;
	let width = xmax-xmin;
	let d = height; // d=largest dimension
	if (width>d) d = width;

	for (let i=0; i<numPoints; i++){
		points[i][0]=(points[i][0]-xmin)/d;
		points[i][1]=(points[i][1]-ymin)/d;
	}

	// sort points by proximity
	let NbinRows=Math.ceil(Math.pow(numPoints,0.25));
  let bins = new Array(numPoints)
	for (let i=0; i<numPoints; i++){
		let p = Math.round(points[i][1]*NbinRows*0.999); // bin row
		let q = Math.round(points[i][0]*NbinRows*0.999); // bin column
		if (p%2) bins[i]=(p+1)*NbinRows-q;
		else bins[i]=p*NbinRows+q+1;
	}

	let key;
	for(let i=1; i<numPoints; i++){ // insertion sort
		key = bins[i];
		let tempF = [points[i][0],points[i][1]];
		let j = i-1;
	  while (j>=0 && (bins[j]>key)){
			bins[j+1] = bins[j];
			points[j+1][0] = points[j][0];points[j+1][1]=points[j][1];
			j--;
		}
		bins[j+1]=key;
		points[j+1][0] = tempF[0]; 
    points[j+1][1] = tempF[1];
	}

	// add big triangle around our point cloud
  points.push([-100,-100],[100,-100],[0,100])
	numPoints+=3;

	// data structures required
	let verts = new Array(3);
  for (var i = 0; i < verts.length; i++)  verts[i] = new Array(3)
  verts[0][0]=numPoints-3;
	verts[0][1]=numPoints-2;
	verts[0][2]=numPoints-1;
	
  let tris = new Array(3);
  for (var i = 0; i < tris.length; i++)  tris[i] = new Array(3)
	tris[0][0]=-1;
	tris[0][1]=-1;
	tris[0][2]=-1;
	
  let nT=1;
  let triangleStack = new Array(numPoints-3)
	let tos=-1;
	// insert all points and triangulate one by one
	for (let ii=0; ii<(numPoints-3); ii++){
		let j=nT-1; // last triangle created
		while (1){
			if (planarPointWithinTriangle(points[ii],points[verts[j][0]],points[verts[j][1]],points[verts[j][2]])){
				nT+=2;
				
				verts[nT-2][0]=ii;
				verts[nT-2][1]=verts[j][1];
				verts[nT-2][2]=verts[j][2];
				verts[nT-1][0]=ii;
				verts[nT-1][1]=verts[j][2];
				verts[nT-1][2]=verts[j][0];

				let adj1=tris[j][0];
				let adj2=tris[j][1];
				let adj3=tris[j][2];

				if (adj1>=0)
					for (let m=0; m<3; m++)
						if (tris[adj1][m]==j){
							tris[adj1][m]=j;
							break;
						}
				if (adj2>=0)
					for (let m=0; m<3; m++)
						if (tris[adj2][m]==j){
							tris[adj2][m]=nT-2;
							break;
						}
				if (adj3>=0)
					for (let m=0; m<3; m++)
						if (tris[adj3][m]==j){
							tris[adj3][m]=nT-1;
							break;
						}
				// adjacencies of new triangles	
				tris[nT-2][0]=j;
				tris[nT-2][1]=tris[j][1];
				tris[nT-2][2]=nT-1;
				tris[nT-1][0]=nT-2;
				tris[nT-1][1]=tris[j][2];
				tris[nT-1][2]=j;
				// replace v3 of containing triangle with P and rotate to v1
				verts[j][2]=verts[j][1];
				verts[j][1]=verts[j][0];
				verts[j][0]=ii;
				// replace 1st and 3rd adjacencies of containing triangle with new triangles
				tris[j][1]=tris[j][0];
				tris[j][2]=nT-2;
				tris[j][0]=nT-1;
				// place each triangle containing P onto a stack, if the edge opposite P has an adjacent triangle
				if (tris[j][1]>=0)
					triangleStack[++tos]=j;
				if (tris[nT-2][1]>=0)
					triangleStack[++tos]=nT-2;
				if (tris[nT-1][1]>=0)
					triangleStack[++tos]=nT-1;
				while (tos>=0){ // looping thru the stack
					let L=triangleStack[tos--];
					let v1 = [points[verts[L][2]][0],points[verts[L][2]][1]];
					let v2 = [points[verts[L][1]][0],points[verts[L][1]][1]];
					let oppVert=-1;
					let oppVertID=-1;
					for (let k=0; k<3; k++){
						if ((verts[tris[L][1]][k]!=verts[L][1])
						   &&(verts[tris[L][1]][k]!=verts[L][2])){
							oppVert=verts[tris[L][1]][k];
							oppVertID=k;
							break;
						}
					}
					let v3 = [points[oppVert][0],points[oppVert][1]];
					let P = [points[ii][0],points[ii][1]];
					
					// check if P in circumcircle of triangle on top of stack
					let cosa=((v1[0]-v3[0])*(v2[0]-v3[0])+(v1[1]-v3[1])*(v2[1]-v3[1]));
					let cosb=((v2[0]-P[0])*(v1[0]-P[0])+(v2[1]-P[1])*(v1[1]-P[1]));
					let sina=((v1[0]-v3[0])*(v2[1]-v3[1])-(v1[1]-v3[1])*(v2[0]-v3[0]));
					let sinb=((v2[0]-P[0])*(v1[1]-P[1])-(v2[1]-P[1])*(v1[0]-P[0]));
					
					if (((cosa<0)&&(cosb<0))||
						((-cosa*((v2[0]-P[0])*(v1[1]-P[1])-(v2[1]-P[1])*(v1[0]-P[0])))>
						 (cosb*((v1[0]-v3[0])*(v2[1]-v3[1])-(v1[1]-v3[1])*(v2[0]-v3[0]))))){

						// swap diagonal, and redo triangles L R A & C
						// initial state:
						let R=tris[L][1];
						let C=tris[L][2];
						let A=tris[R][(oppVertID+2)%3];
						// fix adjacency of A
						if (A>=0)
							for (let m=0; m<3; m++)
								if (tris[A][m]==R){
									tris[A][m]=L;
									break;
								}
						// fix adjacency of C
						if (C>=0)
							for (let m=0;m<3;m++)
								if (tris[C][m]==L){
									tris[C][m]=R;
									break;
								}
						// fix vertices and adjacency of R
						for (let m=0; m<3; m++)
							if (verts[R][m]==oppVert){
								verts[R][(m+2)%3]=ii;
								break;
							}
						for (let m=0; m<3; m++)
							if (tris[R][m]==L){
								tris[R][m]=C;
								break;
							}
						for (let m=0; m<3; m++)
							if (tris[R][m]==A){
								tris[R][m]=L;
								break;
							}
						for (let m=0;m<3;m++)
							if (verts[R][0]!=ii){
								let temp1=verts[R][0];
								let temp2=tris[R][0];
								verts[R][0]=verts[R][1];
								verts[R][1]=verts[R][2];
								verts[R][2]=temp1;
								tris[R][0]=tris[R][1];
								tris[R][1]=tris[R][2];
								tris[R][2]=temp2;
							}
						
						// fix vertices and adjacency of L
						verts[L][2]=oppVert;
						for (let m=0;m<3;m++)
							if (tris[L][m]==C){
								tris[L][m]=R;
								break;
							}
						for (let m=0;m<3;m++)
							if (tris[L][m]==R){
								tris[L][m]=A;
								break;
							}
						// add L and R to stack if they have triangles opposite P;
						if (tris[L][1]>=0)
							triangleStack[++tos]=L;
						if (tris[R][1]>=0)
							triangleStack[++tos]=R;
					}
				}
				break;
			}
		
			// adjust j in the direction of target point ii
			let AB = [points[verts[j][1]][0]-points[verts[j][0]][0],points[verts[j][1]][1]-points[verts[j][0]][1]];
			let BC = [points[verts[j][2]][0]-points[verts[j][1]][0],points[verts[j][2]][1]-points[verts[j][1]][1]];
			let CA = [points[verts[j][0]][0]-points[verts[j][2]][0],points[verts[j][0]][1]-points[verts[j][2]][1]];
			let AP = [points[ii][0]-points[verts[j][0]][0],points[ii][1]-points[verts[j][0]][1]];
			let BP = [points[ii][0]-points[verts[j][1]][0],points[ii][1]-points[verts[j][1]][1]];
			let CP = [points[ii][0]-points[verts[j][2]][0],points[ii][1]-points[verts[j][2]][1]];
			let N1 = [AB[1],-AB[0]];
			let N2 = [BC[1],-BC[0]];
			let N3 = [CA[1],-CA[0]];
			let S1=AP[0]*N1[0]+AP[1]*N1[1];
			let S2=BP[0]*N2[0]+BP[1]*N2[1];
			let S3=CP[0]*N3[0]+CP[1]*N3[1];
			if ((S1>0)&&(S1>=S2)&&(S1>=S3))
				j=tris[j][0];
			else if ((S2>0)&&(S2>=S1)&&(S2>=S3))
				j=tris[j][1];
			else if ((S3>0)&&(S3>=S1)&&(S3>=S2))
				j=tris[j][2];
		}
	}
	
	// count how many triangles we have that dont involve supertriangle vertices
	let nT_final=nT;
	let renumberAdj = new Array (nT)
	let deadTris = new Array (nT)
	for (let i=0; i<nT; i++)		
		if ((verts[i][0]>=(numPoints-3))
			||(verts[i][1]>=(numPoints-3))
			||(verts[i][2]>=(numPoints-3))){
			deadTris[i]=1;
			renumberAdj[i]=nT-(nT_final--);
		}
		else 
			renumberAdj[i]=nT-(nT_final);

	// delete any triangles that contain the supertriangle vertices
  let verts_final = new Array(3*nT_final);
  for (var i = 0; i < verts_final.length; i++)  verts_final[i] = new Array(3)

  let tris_final = new Array(3*nT_final);
  for (var i = 0; i < tris_final.length; i++)  tris_final[i] = new Array(3)


	let index=0;
	for (let i=0; i<nT; i++)		
		if ((verts[i][0]<(numPoints-3))
			&&(verts[i][1]<(numPoints-3))
			&&(verts[i][2]<(numPoints-3))){
			verts_final[index][0]=verts[i][0];
			verts_final[index][1]=verts[i][1];
			verts_final[index][2]=verts[i][2];
			tris_final[index][0]=(1-deadTris[tris[i][0]])*tris[i][0]-deadTris[tris[i][0]];
			tris_final[index][1]=(1-deadTris[tris[i][1]])*tris[i][1]-deadTris[tris[i][1]];
			tris_final[index++][2]=(1-deadTris[tris[i][2]])*tris[i][2]-deadTris[tris[i][2]];
		}
	for (let i=0; i<nT_final; i++){
		if (tris_final[i][0]>=0)
			tris_final[i][0]-=renumberAdj[tris_final[i][0]];
		if (tris_final[i][1]>=0)
			tris_final[i][1]-=renumberAdj[tris_final[i][1]];
		if (tris_final[i][2]>=0)
			tris_final[i][2]-=renumberAdj[tris_final[i][2]];
	}

	// undo the mapping
	numPoints-=3;
	if (width>d)
		d=width;
	for (let i=0;i<numPoints;i++){
		points[i][0]=points[i][0]*d+xmin;
		points[i][1]=points[i][1]*d+ymin;
	}

	console.log("Triangle Vertices:");
	for (let i=0;i<nT_final;i++)
    console.log(`[${verts_final[i][0]},${verts_final[i][1]},${verts_final[i][2]}]`);

	console.log("Triangle Adjacencies:");
	for (let i=0;i<nT_final;i++)
		console.log(`[${tris_final[i][0]},${tris_final[i][1]},${tris_final[i][2]}]`);
    
	console.log("Point Cloud:");
	for (let i=0;i<numPoints;i++)
		console.log(`${i}:(${points[i][0]},${points[i][1]})`);

	return;
}

function get_polygon_internal_angle(p1 , p2) {
  let P1 = new THREE.Vector2 (p1[0], p1[1])
  let P2 = new THREE.Vector2 (p2[0], p2[1])

  let cross = P1.cross(P2)
  return ( Math.PI + Math.atan2(cross, P1.dot(P2)) ) * (180/Math.PI);
}

function is_point_inside_triangle(triangle, point) {
    let A = triangle[0]
    let B = triangle[1]
    let C = triangle[2]
    let P = point
    let Ax = A[0], Ay = A[1]
    let Bx = B[0], By = B[1]
    let Cx = C[0], Cy = C[1]
    let Px = P[0], Py = P[1]

    const area = (x1, y1, x2, y2, x3, y3) => {
			return Math.abs((x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2)))*0.5
		}

    let Area1 = area(Ax, Ay, Bx, By, Cx, Cy)
    let Area2 = area(Px, Py, Bx, By, Cx, Cy)
    let Area3 = area(Ax, Ay, Px, Py, Cx, Cy)
    let Area4 = area(Ax, Ay, Bx, By, Px, Py)

    return Area1 == (Area2 + Area3 + Area4)
}

function earClipping(poligon) {

    let final_triangles = []
    let vertices = [...poligon]
    let original_vertices = [...poligon]
    let triangles_finded = -1
    
    while(triangles_finded != 0) { 
      triangles_finded = 0

      for (let index = 0; index < vertices.length; index ++) { 
        let prev_vertice 
        if (index - 1 < 0) prev_vertice = vertices[vertices.length-1]
        else prev_vertice = vertices[index - 1]

        let next_vertice = vertices[(index + 1) % (vertices.length)]
        let vertice = vertices[index]
        
        let vector1 = [vertice[0] - prev_vertice[0], vertice[1] - prev_vertice[1]]
        let vector2 = [next_vertice[0] - vertice[0], next_vertice[1] - vertice[1]]
        let angle = get_polygon_internal_angle(vector1, vector2)

        if (angle >= 180) continue
        else {
            
            let triangle = [prev_vertice, vertice, next_vertice]
            let points = original_vertices.filter(p => !triangle.includes(p))
            let inside_evaluation = points.filter(p => is_point_inside_triangle(triangle, p))
						let indices = [poligon.indexOf(prev_vertice), poligon.indexOf(vertice), poligon.indexOf(next_vertice)]
						
            if (inside_evaluation.length != 0) continue
            else {
							
              final_triangles.push(indices)

              vertices.splice(index, 1);
              triangles_finded += 1
              break
            }
        }
      }
    }
    return {points: [].concat(...poligon), index: [].concat(...final_triangles)}
}

function sumArray(array) {
    let sum = vec3.create()
    array.forEach(vec => vec3.add(sum, sum, vec))
    return sum;
}

function computeVertexNormals(positions, indices) {
	let preVertNormals = new Array(positions.length / 3)
	preVertNormals = preVertNormals.fill(null).map(() => ([]))
	let normals = []

	for (let i = 0; i < indices.length; i += 3) {
		let first = vec3.fromValues(positions[indices[i + 1] * 3] - positions[indices[i] * 3],
			positions[indices[i + 1] * 3 + 1] - positions[indices[i] * 3 + 1],
			positions[indices[i + 1] * 3 + 2] - positions[indices[i] * 3 + 2])
		let second = vec3.fromValues(positions[indices[i + 2] * 3] - positions[indices[i + 1] * 3],
			positions[indices[i + 2] * 3 + 1] - positions[indices[i + 1] * 3 + 1],
			positions[indices[i + 2] * 3 + 2] - positions[indices[i + 1] * 3 + 2])

		let normal = vec3.create()
		vec3.cross(normal, first, second)
		vec3.normalize(normal, normal)

		preVertNormals[indices[i]].push(normal)
		preVertNormals[indices[i + 1]].push(normal)
		preVertNormals[indices[i + 2]].push(normal)
	}

	preVertNormals.forEach((v, i) => {
		let normal = sumArray(v)
		vec3.normalize(normal, normal)
		normals.push(...normal)
	})

	return normals
}

export { getRandomNumberBetween, range, getImageData, getPixel, mergeBufferAttributes, delaunayTriangulate, earClipping, computeVertexNormals }