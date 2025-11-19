export enum Errors {
	INVALID_KEY = "Invalid key provided",
	INVALID_TOKEN = "Invalid token provided",
	INVALID_WS_PARAMETERS = "No id, token, or key supplied to websocket server",
	CONNECTION_LIMIT_EXCEED = "Server has reached its concurrent user limit",
}



export enum MessageType {
	WEBRTC_SEND_CONNECT = "WEBRTC_SEND_CONNECT",
	WEBRTC_RECV_CONNECT = "WEBRTC_RECV_CONNECT",
	WEBRTC_SEND_PRODUCE = "WEBRTC_SEND_PRODUCE",
	OPEN = "OPEN",
	GETSERVERSENDTRANSPORT = 'GETSERVERSENDTRANSPORT',
	GETSERVERRECVTRANSPORT = 'GETSERVERRECVTRANSPORT',
	LEAVE = "LEAVE",
	DISCONNECT = "DISCONNECT", //used to dc from server
	CANDIDATE = "CANDIDATE",
	OFFER = "OFFER",
	ANSWER = "ANSWER",
	EXPIRE = "EXPIRE",
	HEARTBEAT = "HEARTBEAT",
	ID_TAKEN = "ID-TAKEN",
	ERROR = "ERROR",
	IOSCLIENT = "IOSCLIENT",
	GetCapabilities = "GETRTPCAPABILITIES",
	MediaStreamReady = "CLIENTMEDIAREADY",
	SendProducer = 'SENDPRODUCER',
	SignalConsume = 'SIGNALCONSUME',
	ConnectTransport = 'CONNECTTRANSPORT',
	StreamReady = 'STREAMREADY',
	Connected = 'CONNECTED',
}
