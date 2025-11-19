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
import { DtlsFingerprint, DtlsParameters } from "mediasoup/types";




export const CreateSendTransportHandler = (): ((client: IClient | undefined, message: IMessage) => Promise<boolean>) => {
    
    const handle = async (client: IClient | undefined, message: IMessage) => {
        
        console.log('in connect transport handler', message);
        console.log('opening message fingerprints', message.payload.fingerprints[0]);
        const fingerPrintFromMsg = message.payload.fingerprints[0] as DtlsFingerprint;
        const iterableFingerprint = [fingerPrintFromMsg];
        const sendTransport = RouterManager.getInstance().getSendTransportFromClient(message.src);
        //const dtlsParameters: DtlsParameters = {role: message.payload.role, fingerprints: iterableFingerprint};
        const dtlsParams: DtlsParameters = {role: message.payload.role, fingerprints: iterableFingerprint};
        try {
            if(sendTransport){
                await sendTransport.connect({ dtlsParameters: dtlsParams }); 
                sendTransport.enableTraceEvent(['probation']);
            }
            client?.send({type: 'CONNECTSUCCESS', payload: 'transportConnected'});
            // Send a success acknowledgment back to the client.
           
        } catch (error) {
            console.error('Failed to connect transport:', error);
           
        }
        return true;
    };
    return handle;
};





  