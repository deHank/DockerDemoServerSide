import type WebSocket from "ws";
import * as mediasoup from 'mediasoup';
import { Consumer, Producer, Transport } from "mediasoup/types";

export interface IClient {
	getId(): string;

	getToken(): string;

	getSocket(): WebSocket | null;

	setSocket(socket: WebSocket | null): void;

	setiOSToken(token: string): void;

	getLastPing(): number;

	getiOSToken(): string;

	getTransport(): mediasoup.types.WebRtcTransport<mediasoup.types.AppData> | null;

	isIOS(): boolean;

	setLastPing(lastPing: number): void;

	send<T>(data: T): void;

	setTransport(transport: mediasoup.types.WebRtcTransport<mediasoup.types.AppData>): void;

	setProducerId(id: string): void;

	getProducerId(): string;

	setProducer(producer: Producer): void;

	getProducer(): Producer | null;

	setConsumer(consumer: Consumer): void;

	getConsumer(): Consumer | null;
}

export class Client implements IClient {
	private readonly id: string;
	private readonly token: string;
	private iOSToken: string;
	private ios: boolean = false;
	private socket: WebSocket | null = null;
	private lastPing: number = new Date().getTime();
	private transport: mediasoup.types.WebRtcTransport<mediasoup.types.AppData> | null = null;
	private producerId: string;
	private producer: Producer | null = null;
	private consumer: Consumer | null = null;

	constructor({ id, token }: { id: string; token: string }) {
		this.id = id;
		this.token = token;
		this.iOSToken = "nil";
		this.producerId = 'nil';
	}
	setConsumer(consumer: Consumer): void {
		this.consumer = consumer;
	}
	getConsumer(): Consumer | null {

		return this.consumer;
	}
	setProducerId(id: string): void {
		this.producerId = id;
	}
	getProducerId(): string {
		return this.producerId;
	}

	setProducer(producer: Producer): void {
		this.producer = producer;
	}

	getProducer(): Producer | null {
		if (this.producer) {
			return this.producer;
		}
		return null;
	}
	public getId(): string {
		return this.id;
	}

	public setTransport(transport: mediasoup.types.WebRtcTransport<mediasoup.types.AppData>) {
		this.transport = transport;
	}

	public getTransport(): mediasoup.types.WebRtcTransport<mediasoup.types.AppData> | null {
		if (this.transport) {

			return this.transport;
		}
		return null;
	}

	public getToken(): string {
		return this.token;
	}

	public getiOSToken(): string {
		return this.iOSToken;
	}

	public getSocket(): WebSocket | null {
		return this.socket;
	}

	public setSocket(socket: WebSocket | null): void {
		this.socket = socket;
	}

	public setiOSToken(token: string) {
		this.iOSToken = token;
		this.ios = true;
	}

	public isIOS() {
		return this.ios;
	}
	public getLastPing(): number {
		return this.lastPing;
	}

	public setLastPing(lastPing: number): void {
		this.lastPing = lastPing;
	}

	public send<T>(data: T): void {
		this.socket?.send(JSON.stringify(data));
	}
}
