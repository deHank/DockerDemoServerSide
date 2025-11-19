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



export const ConnectedHandler = (): ((client: IClient | undefined, message: IMessage) => Promise<boolean>) => {
    //CLIENTMEDIAREADY
    const handle = async (client: IClient | undefined, message: IMessage) => {
        console.log('in connectected handler', message);

        console.log('opening message fingerprints', message.payload.fingerprints[0]);
        const fingerPrintFromMsg = message.payload.fingerprints[0] as DtlsFingerprint;
        const iterableFingerprint = [fingerPrintFromMsg];
        
        //const dtlsParameters: DtlsParameters = {role: message.payload.role, fingerprints: iterableFingerprint};
        const dtlsParams: DtlsParameters = {role: message.payload.role, fingerprints: iterableFingerprint};

        // Assuming this block is inside an async function on your server
        if (client) {
        const transport = RouterManager.getInstance().getRecvTransportFromClient(client.getId());
        
            if (transport) {
                try {
                    // transport.
                    // CRITICAL FIX 1: Await the connect call to handle the promise result
                    await transport.connect({ dtlsParameters: dtlsParams });
                    
                    // CRITICAL FIX 2: Call resume only AFTER connect is successful
                    // (Assuming you want to resume the stream immediately)
                    // await transport.resume(); // Or resume the consumer later

                    console.log(`SUCCESS: Transport ${transport.id} connected via DTLS.`);
                    
                } catch (error) {
                    // CRITICAL FIX 3: Log the full error to see the DTLS failure reason
                    console.error(`DTLS FAILED for client ${client.getId()}:`, error); 
                    // The logs will now show "ssl-handshake-failure" or "invalid fingerprint"
                }
            } else {
                console.error(`Error: Transport not found for client ID: ${client.getId()}`);
            }
        }

        return true;
    }

    return handle;
};





  