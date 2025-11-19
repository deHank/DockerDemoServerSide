import { MessageType } from "../enums.ts";
import apn from "@parse/node-apn";
import {
	HeartbeatHandler,
	TransmissionHandler,
	IOSTransmissionHandler,
	SettingsHandler,
	ConsumeSignalHandler,
	ConnectedHandler,
	HandleReqSendTransport,
	HandleConnectSendTransport,
	HandleReqRecvTransport,
	HandleConnectRecvTransport,
	ProducerCreationHandler,
} from "./handlers/index.ts";
import type { IHandlersRegistry } from "./handlersRegistry.ts";
import { HandlersRegistry } from "./handlersRegistry.ts";
import type { IClient } from "../models/client.ts";
import type { IMessage } from "../models/message.ts";
import type { IRealm } from "../models/realm.ts";
import type { Handler } from "./handler.ts";
import { MediaStreamHandler } from "./handlers/mediastream/index.ts";
;
import { promises } from "dns";
import { Client } from "pg";

export interface IMessageHandler {
	handle(client: IClient | undefined, message: IMessage): boolean | Promise<boolean>;
}

export class MessageHandler implements IMessageHandler {
	constructor(
		realm: IRealm,
		apnProvider: apn.Provider,
		private readonly handlersRegistry: IHandlersRegistry = new HandlersRegistry(),
	) {
		const transmissionHandler: Handler = TransmissionHandler({
			realm,
			apnProvider,
		});
		const heartbeatHandler: Handler = HeartbeatHandler;

		
		const consumeSignalHandler: Handler = ConsumeSignalHandler({realm});
		const mediaStreamHandler: Handler = MediaStreamHandler({realm});
		const handleMediaStream = (client: IClient | undefined, message: IMessage) =>
			mediaStreamHandler(client, message);


		


		const iOSTransmissionHandler: Handler = IOSTransmissionHandler({
			realm,
			apnProvider,
		});
		const settingsHandler: Handler = SettingsHandler();

		const sendTransportHandler: Handler = HandleReqSendTransport();

		const handleSendTransport = (client: IClient | undefined, message: IMessage) =>
			sendTransportHandler(client, message);

		const handleSettingsTransmission = (client: IClient | undefined, message: IMessage) =>
			settingsHandler(client, message);

		const handleTransmission: Handler = (
			client: IClient | undefined,
			{ type, src, dst, payload }: IMessage,
		): boolean => {
			return transmissionHandler(client, {
				type,
				src,
				dst,
				payload,
			});
		};

		const handleIOSTransmission: Handler = (
			client: IClient | undefined,
			{ type, src, dst, payload }: IMessage,
		): boolean => {
			return iOSTransmissionHandler(client, {
				type,
				src,
				dst,
				payload,
			});
		};

		const handleConsumeSignal: Handler = (
			client: IClient | undefined,
			{ type, src, dst, payload }: IMessage,
		): Promise<boolean> => {
			return consumeSignalHandler(client, {
				type,
				src,
				dst,
				payload,
			});
		};

		const handleHeartbeat = (client: IClient | undefined, message: IMessage) =>
			heartbeatHandler(client, message);

		
		const connectSendTransportHandler: Handler = HandleConnectSendTransport();

		const handleSendTransConnect = (client: IClient | undefined, message: IMessage) =>
			connectSendTransportHandler(client, message);

		const connectRecvTransportHandler: Handler = HandleConnectRecvTransport();

		const handleRecvTransConnect = (client: IClient | undefined, message: IMessage) =>
			connectRecvTransportHandler(client, message);

		const recvTransportHandler: Handler = HandleReqRecvTransport();

		const handleRecvTransport = (client: IClient | undefined, message: IMessage) =>
			recvTransportHandler(client, message);

		const createProducerHandler: Handler = ProducerCreationHandler();

		const handleProducerCreation = (client: IClient | undefined, message: IMessage) =>
			createProducerHandler(client, message);

		this.handlersRegistry.registerHandler(
			MessageType.WEBRTC_SEND_PRODUCE,
			handleProducerCreation,
		);
		
		this.handlersRegistry.registerHandler(
			MessageType.WEBRTC_RECV_CONNECT,
			handleRecvTransConnect,
		);

		this.handlersRegistry.registerHandler(
			MessageType.GETSERVERRECVTRANSPORT,
			handleRecvTransport,
		);

		this.handlersRegistry.registerHandler(
			MessageType.WEBRTC_SEND_CONNECT,
			handleSendTransConnect,
		);

		this.handlersRegistry.registerHandler(
			MessageType.GETSERVERSENDTRANSPORT,
			handleSendTransport,
		);


		this.handlersRegistry.registerHandler(
			MessageType.MediaStreamReady,
			handleMediaStream,
		);

		this.handlersRegistry.registerHandler(
			MessageType.SignalConsume,
			handleConsumeSignal,
		);

		

		this.handlersRegistry.registerHandler(
			MessageType.HEARTBEAT,
			handleHeartbeat,
		);
		this.handlersRegistry.registerHandler(
			MessageType.OFFER,
			handleTransmission,
		);
		this.handlersRegistry.registerHandler(
			MessageType.GetCapabilities,
			handleSettingsTransmission,
		);
		this.handlersRegistry.registerHandler(
			MessageType.ANSWER,
			handleTransmission,
		);
		this.handlersRegistry.registerHandler(
			MessageType.SendProducer,
			handleTransmission,
		);
		this.handlersRegistry.registerHandler(
			MessageType.CANDIDATE,
			handleTransmission,
		);
		this.handlersRegistry.registerHandler(
			MessageType.LEAVE,
			handleTransmission,
		);
		this.handlersRegistry.registerHandler(
			MessageType.EXPIRE,
			handleTransmission,
		);
		this.handlersRegistry.registerHandler(
			MessageType.IOSCLIENT,
			handleIOSTransmission,
		);
		this.handlersRegistry.registerHandler(
			MessageType.DISCONNECT,
			handleTransmission,
		);
	}

	public handle(client: IClient | undefined, message: IMessage):  Promise<boolean> | boolean {
		return this.handlersRegistry.handle(client, message);
	}
}
