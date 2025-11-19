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



// This is a new asynchronous function that will be called by the synchronous handler.
// It contains the MediaSoup setup logic that needs to be awaited.
const handleProducerCreation = async (client: IClient | undefined, message: IMessage) => {
    if (client) {
        console.log('in handleProducerCreation msg is', message);
        const requestId = message.payload.requestId;
        const sendTransport = RouterManager.getInstance().getSendTransportFromClient(client.getId());
        if(sendTransport){
        
            const producer = await sendTransport.produce(message.payload.produceParamters);
            console.log('before undefined message');
            RouterManager.getInstance().setProducerForClient(client.getId(), producer);
            const payload = {status: 'ok', requestId:requestId, producerId: producer.id};
            console.log('after underfined message');
            // const payload = {status: 'ok', requestId:requestId, rtpCapabilities: router.rtpCapabilities};
            
            client.send({MessageType: 'PRODUCERFROMSERVERCREATED', payload});
            return;
        }
       
    }

};


export const ProducerCreationHandler = (

): ((cclient: IClient | undefined, message: IMessage) => boolean) => {
    console.log("in settings trying to generate");
    const handle = (client: IClient | undefined, message: IMessage) => {
        console.log('creating settings handler');
        // We now call the async function here, which is fine
        // as the handler doesn't need to return a value that depends on its result.
        // It's a fire-and-forget pattern.
        handleProducerCreation(client, message);

        return true;
    };
    return handle;
};

