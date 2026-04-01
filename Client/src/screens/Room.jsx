import React, { use, useCallback, useEffect ,useState } from 'react'
import { useSocket } from '../context/SocketProvider'
import peer from '../service/Peer';
//import ReactPlayer from 'react-player'

const Room = () => {
    const socket = useSocket();
    const [remoteSocketId , setRemoteSocketId] = useState(null);
    const [myStream , setMystream] = useState(null);
    const [remoteStream , setRemoteStream] = useState(null);

    const handleUserJoined = useCallback(({email,id})=>{
        setRemoteSocketId(id);
     },[setRemoteSocketId]);

    const handleCallUser = useCallback(async()=>{
        const stream = await navigator.mediaDevices.getUserMedia({
          audio:true , 
          video:true 
        });  
        const offer = await peer.getOffer();
        socket.emit("user:call",{to: remoteSocketId ,offer});
        setMystream(stream);
     },[remoteSocketId,socket]);

    const handleIncommingCall = useCallback(async({from,offer}) => {
        setRemoteSocketId(from);
        const stream = await navigator.mediaDevices.getUserMedia({
          audio:true , 
          video:true 
        });  
        setMystream(stream);
        const ans = await peer.getAnswer(offer);
        socket.emit("call:accepted",{to :from , ans});
    },[remoteSocketId,socket]);
    
    const sendStream = useCallback(()=>{
       for(const track of myStream.getTracks()) {
          peer.peer.addTrack(track , myStream);
       }
    })
    const handleCallAccept = useCallback(async({from,ans}) => {
       await peer.setLocalDescription(ans);
       console.log(`callAccepted !`)
       sendStream();
  
    },[myStream]);

    const handleNegoNeeded = useCallback(async () => {
      const offer = await peer.getOffer();
      socket.emit('peer:nego:needed',{offer , to : remoteSocketId});
   },[remoteSocketId,socket]);
     
   const handleNegoIncomming = useCallback( async ({from , offer}) => {
     const ans = peer.getAnswer(offer);
     socket.emit('peer:nego:done',{ to : from , ans});
   },[socket]);

   const handleNegoNeedFinal = useCallback( async({ans})=>{
       await peer.setLocalDescription(ans);
   },[]);

    useEffect(() => {
       peer.peer.addEventListener('negotiationneeded', handleNegoNeeded);

       return () => {
         peer.peer.removeEventListener('negotiationneeded', handleNegoNeeded);
       }
    },[handleNegoNeeded]);


    useEffect(() => {
      peer.peer.addEventListener('track',async ev =>{
        const remoteStream = ev.streams[0];
        setRemoteStream(remoteStream);
      })
    },[]);

    useEffect(()=>{
        socket.on("user:joined",handleUserJoined);
        socket.on("incomming:call",handleIncommingCall);
        socket.on("call:accepted",handleCallAccept);
        socket.on('peer:nego:needed',handleNegoIncomming);
        socket.on('peer:nego:final',handleNegoNeedFinal);
          return () => {
            socket.off("user:joined",handleUserJoined);
            socket.off('incomming:call',handleIncommingCall)
            socket.off('call:accepted',handleCallAccept);
            socket.off('peer:nego:needed',handleNegoIncomming);
            socket.off('peer:nego:final',handleNegoNeedFinal);
         }
    },[socket,handleUserJoined,handleIncommingCall,handleCallAccept,handleNegoIncomming,handleNegoNeedFinal]);


  return (
    <div> 
        <h1>Room page</h1>
        <h2>{remoteSocketId? "Connected":"No one in the room"}</h2>
        { remoteSocketId && <button onClick={handleCallUser}>CAll</button>  }
        {remoteStream && <button >Send stream</button>}

        {myStream && (
         <> <h1>myStream</h1>
          <video
            autoPlay
            muted
            style={{ height: "50px", width: "50px", backgroundColor: "black" }}
            ref={(video) => {
              if (video) video.srcObject = myStream;
            }}
          />
         </>
        )}

        {remoteStream && (
         <> <h1>remoteStream</h1>
          <video
            autoPlay
            muted
            style={{ height: "400px", width: "600px", backgroundColor: "black" }}
            ref={(video) => {
              if (video) video.srcObject = remoteStream;
            }}
          />
         </>
        )}
    </div>
  )
}

export default Room