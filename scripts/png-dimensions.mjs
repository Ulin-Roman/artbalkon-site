// Read PNG IHDR dimensions without decoding pixels or adding an image dependency.
export function pngDimensions(bytes){
 const signature=[137,80,78,71,13,10,26,10];
 if(bytes.length<33||signature.some((byte,index)=>bytes[index]!==byte))throw Error('Invalid PNG signature');
 if(bytes.readUInt32BE(8)!==13||bytes.toString('ascii',12,16)!=='IHDR')throw Error('Missing PNG IHDR');
 const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20);
 if(!width||!height)throw Error('Invalid PNG dimensions');
 return {width,height};
}
