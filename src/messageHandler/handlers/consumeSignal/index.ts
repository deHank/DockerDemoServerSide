import { Client } from "pg";
import type { IClient } from "../../../models/client.ts";
import { IRealm, Realm } from "../../../models/realm.ts";
import * as mediasoup from 'mediasoup';
import { create } from "domain";
import { handleClientScriptLoad } from "next/script.js";
import { IMessage } from "../../../models/message.ts";
import { RouterManager } from '../../../services/routerManager/index.ts';
import { Router } from "express";
import { SERVER_PROPS_GET_INIT_PROPS_CONFLICT } from "next/dist/lib/constants.js";




export const ConsumeSignalHandler = ({
    realm,
}: {
    realm: IRealm;
}): ((client: IClient | undefined, message: IMessage) => Promise<boolean>) => {
    
    const handle = async (client: IClient | undefined, message: IMessage) => {
        
        console.log("in consume Signal Handler", message);

        if(client){
            const sendTransport = RouterManager.getInstance().getSendTransportFromClient(client.getId());
            const dtlsParameters = message.payload.dtlsParameters;
            if(!sendTransport){
                console.log('no send transport gotten');
                process.exit(0);
            }
            try {
                // 1. Finalize the DTLS handshake
                await sendTransport.connect({ dtlsParameters });
                
                client.send({type: 'SENDTRANSCONNECTED', payload: 'empty'});
                console.log('CONNECTED TO SENDTRANSPORt');
            } catch (error) {
                console.log('[handleWebrtcSendConnect] DTLS Failure:', error);
                // Send failure ACK back to the client
                
            }

        }
        return true;
    };
    return handle;
};





  