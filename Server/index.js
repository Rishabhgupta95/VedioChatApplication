import { Server } from "socket.io";
const io = new Server(8000,{
    cors : true,
});
const EmailToSocketIdMap = new Map();
const SocketIdToEmailmap = new Map();
//EventListner which estabilished a connect betweeen client and server 
io.on('connection',socket => {
    console.log('socket connect ',socket.id);
    socket.on("room:join",(data) => {
        const {email,room} = data;
        EmailToSocketIdMap.set(email,socket.id);
        SocketIdToEmailmap.set(socket.id,email);
        io.to(room).emit('user:joined',{email, id:socket.id});
        socket.join(room);
        io.to(socket.id).emit('room:join',data);
    });

    socket.on('user:call',({to,offer}) => {
        io.to(to).emit('incomming:call',{from : socket.id , offer});
    });

    socket.on('call:accepted',({to,ans}) => {
        io.to(to).emit('call:accepted',{from : socket.id , ans});
    });

     socket.on('peer:nego:needed',({offer,to}) => {
        io.to(to).emit('call:nego:needed',{from : socket.id , offer});
    });
    
    socket.on('peer:nego:done',({to,ans}) => {
      to.to(to).emit('peer:nego:final',({from :socket.id , ans}));
    });
});