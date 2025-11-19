import { MessageType } from "../../../enums.ts";
import type { IClient } from "../../../models/client.ts";
import type { IMessage } from "../../../models/message.ts";
import type { IRealm } from "../../../models/realm.ts";
import apn from "@parse/node-apn";
import { RouterManager } from "../../../services/routerManager/index.ts";

export const TransmissionHandler = ({
	realm,
	apnProvider,
}: {
	realm: IRealm;
	apnProvider: apn.Provider;
}): ((client: IClient | undefined, message: IMessage) => boolean) => {
	const handle = async (client: IClient | undefined, message: IMessage) => {
		const type = message.type;
		const srcId = message.src;
		const dstId = message.dst;
		const payload = message.payload;
		const router = await RouterManager.getInstance().getRouter();
		console.log('IN HANDLE TRANSMISSION MESSAGE', message);
		const destinationClient = realm.getClientById(dstId);
		//get callers recv transport 
		if(type == MessageType.OFFER){
			const recvTransport = RouterManager.getInstance().getRecvTransportFromClient(message.src);
			const theirProducerId = RouterManager.getInstance().getProducerFromClient(message.dst)?.id;
			if(!theirProducerId || !router){
				console.log('no producerid found for person they are calling');
				process.exit(0);
			}
			const consumer = await recvTransport?.consume({producerId: theirProducerId, rtpCapabilities: router.rtpCapabilities, paused: true});
			if(!consumer){
				console.log('no consumer for this client');
				process.exit(0);
			}
			
			const payload = { theirProducerId: theirProducerId, rtpParameters:consumer.rtpParameters, id: consumer.id, kind: consumer.kind };
			RouterManager.getInstance().setConsumerForClient(client?.getId(), consumer);
			client?.send({MessageType: 'CONSUMERMADE', payload: payload});
			

		}
	

		return true;
	};

	return handle;
};
