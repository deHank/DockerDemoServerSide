import * as mediasoup from 'mediasoup';
import { Consumer, Producer, Router, Transport, Worker } from 'mediasoup/types';

const mediaCodecs: mediasoup.types.RtpCodecCapability[] = [
    
    {
        kind: 'video',
        mimeType: 'video/VP8',
        clockRate: 90000,
        parameters: {
            'x-google-start-bitrate': 1000
        },
        preferredPayloadType: 98,
        
    },
   
    
];

async function createWorker() {
    const worker = await mediasoup.createWorker({
        logLevel: 'debug', // Set log level to 'warn' to reduce noise
        rtcMinPort: 10000,
        rtcMaxPort: 10100,
    });

    worker.on('died', () => {
        console.error('mediasoup worker died, exiting in 2 seconds...');
        setTimeout(() => process.exit(1), 2000);
    });

    // Create a router on the worker
    const router = await worker.createRouter({ mediaCodecs: mediaCodecs });
    RouterManager.getInstance().setWorker(worker);
    RouterManager.getInstance().setRouter(router);
}

export class RouterManager {
	setConsumerForClient(senderId: any, consumer: mediasoup.types.Consumer<mediasoup.types.AppData>) {
		this.consumers.set(senderId, consumer);
	}

    getConsumerForClient(clientId: string){
        return this.consumers.get(clientId);
    }
	getProducerFromClient(senderId: any) {
		return this.producers.get(senderId);
	}
   
    setProducerForClient(clientId: string, producer: Producer){
        this.producers.set(clientId, producer);
    }
    
    private consumers: Map<string, Consumer> = new Map();
    private producers: Map<string, Producer> = new Map();
    private router: Router | undefined;
    private static instance: RouterManager;
    private workers: Worker[] = [];
    private worker: Worker | undefined;
    private readonly rooms: Map<string, Router> = new Map();
    private sendTransports: Map<string, Transport> = new Map();
    private recvTransports: Map<string, Transport> = new Map();
    private constructor() { }

    public static getInstance(): RouterManager {
        if (!RouterManager.instance) {
            RouterManager.instance = new RouterManager();
            createWorker();
        }
        return RouterManager.instance;
    }

     setWorker(worker: mediasoup.types.Worker<mediasoup.types.AppData>) {
        this.worker = worker;
    }

    getWorker(): Worker | undefined {
        return this.worker;
    }
    

    setRouter(router: mediasoup.types.Router<mediasoup.types.AppData>) {
        this.router = router;
    }

    getRouter(): Router | undefined{
        return this.router;
    }

    saveSendTransportToClient(id: string, transport: Transport) {
        this.sendTransports.set(id, transport);
    }
	getSendTransportFromClient(id: string) {
		return this.sendTransports.get(id);
	}

    saveRecvTransportToClient(id: string, transport: Transport) {
        this.recvTransports.set(id, transport);
    }
    
    getRecvTransportFromClient(id: string) {
		return this.recvTransports.get(id);
	}

   

    

    public getExistingRouter(roomId: string): Router | undefined {
        return this.rooms.get(roomId);
    }

    
}