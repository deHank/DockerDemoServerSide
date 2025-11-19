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

let router: mediasoup.types.Router<mediasoup.types.AppData>;
let worker: mediasoup.types.Worker<mediasoup.types.AppData>;
let producer;

// This is a new asynchronous function that will be called by the synchronous handler.
// It contains the MediaSoup setup logic that needs to be awaited.
const handleSettingsUpdate = async (client: IClient | undefined, message: IMessage) => {
    if (client) {
        console.log('in settings handler msg is', message);
        const router = await RouterManager.getInstance().getRouter();
        if(router){
            const requestId = message.payload.requestId;
            const payload = {status: 'ok', requestId:requestId, rtpCapabilities: router.rtpCapabilities};
            
            client.send({MessageType: 'RTPCAPFROMSERVER', payload});
        }
    }

};


export const SettingsHandler = (

): ((cclient: IClient | undefined, message: IMessage) => boolean) => {
    console.log("in settings trying to generate");
    const handle = (client: IClient | undefined, message: IMessage) => {
        console.log('creating settings handler');
        // We now call the async function here, which is fine
        // as the handler doesn't need to return a value that depends on its result.
        // It's a fire-and-forget pattern.
        handleSettingsUpdate(client, message);

        return true;
    };
    return handle;
};

