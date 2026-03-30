const fs = require('fs');
const { PNG } = require('./node_modules/pngjs');

// To find the main grey box, we know it's large and roughly at center-left of the monitor.
fs.createReadStream('assets/upload_illus.png').pipe(new PNG()).on('parsed', function() {
    let regions = [];
    let checked = new Set();
    
    // We only care about X between 160 and 700 (left side of the monitor)
    // Monitor X range: 160 to 1280.
    // The grey box `Image` is at X=160 + (60*2) = 280 roughly.
    // Let's sample the pixel around X=400, Y=800
    let targetC = null;
    let sx = 0, sy = 0;
    for(let y = 600; y < 1000; y+=10){
        for(let x = 200; x < 600; x+=10){
            let idx = (this.width * y + x) << 2;
            let r = this.data[idx], g = this.data[idx+1], b = this.data[idx+2];
            // Look for a grey near 244
            if(r >= 235 && r <= 250 && Math.abs(r-g)<3 && Math.abs(g-b)<3) {
                sx = x; sy = y; targetC = [r,g,b]; break;
            }
        }
        if(targetC) break;
    }
    
    if(!targetC) { console.log("Did not find grey pixels!"); return; }
    
    // Flood fill to find the bounds
    let q = [[sx, sy]];
    checked.add(sy*this.width + sx);
    let minX=sx, maxX=sx, minY=sy, maxY=sy;
    
    while(q.length > 0) {
        let [x, y] = q.pop();
        if(x<minX) minX=x;
        if(x>maxX) maxX=x;
        if(y<minY) minY=y;
        if(y>maxY) maxY=y;
        
        let neighbors = [[x-1,y], [x+1,y], [x,y-1], [x,y+1]];
        for(let [nx, ny] of neighbors) {
            if(nx<0 || nx>=this.width || ny<0 || ny>=this.height) continue;
            let k = ny*this.width + nx;
            if(!checked.has(k)) {
                checked.add(k);
                let id = (ny*this.width + nx)*4;
                let r = this.data[id], g = this.data[id+1], b = this.data[id+2];
                // if match target roughly
                if(Math.abs(r-targetC[0])<5 && Math.abs(g-targetC[1])<5 && Math.abs(b-targetC[2])<5) {
                    q.push([nx,ny]);
                }
            }
        }
    }
    console.log(`BBOX for grey box: X=${minX}..${maxX}, Y=${minY}..${maxY}`);
    console.log(`Width=${maxX-minX+1}, Height=${maxY-minY+1}`);
    console.log(`Center: X=${minX + (maxX-minX)/2}, Y=${minY + (maxY-minY)/2}`);
    console.log(`Percentages (1440x1704):`);
    console.log(`left: ${(minX + (maxX-minX)/2)/this.width*100}%`);
    console.log(`top: ${(minY + (maxY-minY)/2)/this.height*100}%`);
    console.log(`width: ${(maxX-minX+1)/this.width*100}%`);
});
