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
import { DtlsFingerprint, DtlsParameters } from "mediasoup/types";




    

    

// This creates the send Transport for the calling client
export const connectRecvTransport = async (client: IClient | undefined, message: IMessage) => {
    
    
    if (client) {
        const router = await RouterManager.getInstance();
        if(router){
            console.log('called connectRecvTransport with msg:', message);
            const fingerPrintFromMsg = message.payload.dtlsParameters.fingerprints[0] as DtlsFingerprint;
            const iterableFingerprint = [fingerPrintFromMsg];
            const dtlsParams: DtlsParameters = {role: message.payload.dtlsParameters.role, fingerprints: iterableFingerprint};
            const transport = router.getRecvTransportFromClient(client.getId());
            try {
                await transport?.connect({dtlsParams});
                console.log("send transport for client connected");
            }catch(e){
                
            }
            // const transport = await router.createWebRtcTransport(webRtcTransportOptions );
            // RouterManager.getInstance().saveSendTransportToClient(client.getId(), transport);
           
            // const webrtcTransportOptions = {
            //     id: transport.id,
            //     iceParameters: transport.iceParameters,
            //     iceCandidates: transport.iceCandidates,
            //     dtlsParameters: transport.dtlsParameters,
            //     sctpParameters: transport.sctpParameters,
            // };

            // const payload = {status: 'ok', requestId:requestId, sendTransportFromServer: webrtcTransportOptions};
            
            // client.send({MessageType: 'SENDTRANSPORTCREATED', payload: payload});
            // console.log('sent transport created msg');
        }
        
    }
    return true;
};


export const HandleConnectRecvTransport = (

): ((cclient: IClient | undefined, message: IMessage) => boolean) => {
    console.log("in settings trying to generate");
    const handle = (client: IClient | undefined, message: IMessage) => {
        console.log('try to make recvtransport connect');
        // We now call the async function here, which is fine
        // as the handler doesn't need to return a value that depends on its result.
        // It's a fire-and-forget pattern.
        connectRecvTransport(client, message);

        return true;
    };
    return handle;
};






