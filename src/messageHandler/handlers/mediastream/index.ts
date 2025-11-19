import { RtpCodecParameters, RtpEncodingParameters, RtpHeaderExtension, RtpHeaderExtensionParameters } from "mediasoup/types";
import type { IClient } from "../../../models/client.ts";
import { IMessage } from "../../../models/message.ts";
import { RouterManager } from '../../../services/routerManager/index.ts';
import * as mediasoup from 'mediasoup';
import { IRealm } from "../../../models/realm.ts";
import { setFlagsFromString } from "v8";


// export const ConsumeSignalHandler = ({
//     realm,
// }: {
//     realm: IRealm;
// }): ((client: IClient | undefined, message: IMessage) => Promise<boolean>) => {
    
//     const handle = async (client: IClient | undefined, message: IMessage) => {

export const MediaStreamHandler  = ({
    realm,
}: {	
    realm: IRealm;
}): ((client: IClient | undefined, message: IMessage) => Promise<boolean>) => {
    //CLIENTMEDIAREADY
    const handle = async (client: IClient | undefined, message: IMessage) => {
		if (client) {
		const nowTime = new Date().getTime();
		client.setLastPing(nowTime);

		const router = RouterManager.getInstance();
		const consumer = router.getConsumerForClient(message.src);
		
		const ourRouter = router.getRouter();
		const params = ourRouter?.rtpCapabilities;

		 const payload = message.payload.rtpParameters as unknown as {
			mid: string;
			codecs: RtpCodecParameters[];
			headerExtensions: RtpHeaderExtensionParameters[];
			encodings: RtpEncodingParameters[];
			rtcp: any;
		};
		
	
		if(message.payload){
			console.log("called mediaStream handler", message);
			// const mediaCodecs: mediasoup.types.RtpCodecParameters[] = message.payload.codecs;
			
			consumer?.resume();
			consumer?.requestKeyFrame();
			console.log('unpausing stream');
		};

	}

	

	
	
	  
	  
	
	
	return true;
};
return handle;
};

const mediaCodecs: mediasoup.types.RtpCodecParameters[] = [
	{
		mimeType: 'audio/opus',
		clockRate: 48000,
		channels: 2,
		payloadType: 96
	},
	{
		mimeType   : 'video/h264',
		clockRate  : 90000,
		parameters :
		{
			'packetization-mode'      : 1,
			'profile-level-id'        : '4d0032',
			'level-asymmetry-allowed' : 1,
			
            'x-google-start-bitrate': 9000,


            'x-google-min-bitrate':2000
		},
		payloadType: 93
	},
];
