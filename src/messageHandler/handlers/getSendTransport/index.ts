import { Client } from "pg";
import type { IClient } from "../../../models/client.ts";
import { IRealm, Realm } from "../../../models/realm.ts";
import * as mediasoup from 'mediasoup';
import { create } from "domain";
import { handleClientScriptLoad } from "next/script.js";
import { IMessage } from "../../../models/message.ts";
import { RouterManager } from '../../../services/routerManager/index.ts';
import { Router } from "express";
import { read } from "fs";
import { send } from "process";

let router: mediasoup.types.Router<mediasoup.types.AppData>;
let worker: mediasoup.types.Worker<mediasoup.types.AppData>;
let producer;



    

    

// This creates the send Transport for the calling client
export const getSendTransport = async (client: IClient | undefined, message: IMessage) => {
    
    
    if (client) {
        const router = await RouterManager.getInstance().getRouter();
        if(router){
            console.log('caled get sendTransport', message);
            const requestId = message.payload.requestId;
            const transport = await router.createWebRtcTransport(webRtcTransportOptions );
            RouterManager.getInstance().saveSendTransportToClient(client.getId(), transport);
           
            const webrtcTransportOptions = {
                id: transport.id,
                iceParameters: transport.iceParameters,
                iceCandidates: transport.iceCandidates,
                dtlsParameters: transport.dtlsParameters,
                sctpParameters: transport.sctpParameters,
            };

            const payload = {status: 'ok', requestId:requestId, sendTransportFromServer: webrtcTransportOptions};
            
            client.send({MessageType: 'SENDTRANSPORTCREATED', payload: payload});
            console.log('sent transport created msg');
        }
        
    }
    return true;
};


export const HandleReqSendTransport = (

): ((cclient: IClient | undefined, message: IMessage) => boolean) => {
    console.log("in settings trying to generate");
    const handle = (client: IClient | undefined, message: IMessage) => {
        console.log('making sendTransport on server');
        // We now call the async function here, which is fine
        // as the handler doesn't need to return a value that depends on its result.
        // It's a fire-and-forget pattern.
        getSendTransport(client, message);

        return true;
    };
    return handle;
};


const webRtcTransportOptions: mediasoup.types.WebRtcTransportOptions = {
	// listenInfos is not needed since webRtcServer is used.
	// However passing MEDIASOUP_USE_WEBRTC_SERVER=false will change it.

	listenIps: [
    {
        ip: '0.0.0.0',
        announcedIp: '127.0.0.1' // replace by public IP address
    }
    ],
    
    initialAvailableOutgoingBitrate: 1000000,
    enableTcp: true,
    enableUdp: true,
	enableSctp: true,
	maxSctpMessageSize: 262144,
	// Additional options that are not part of WebRtcTransportOptions.
	}
	
	;




