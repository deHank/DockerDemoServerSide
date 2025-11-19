import type { IClient } from "../models/client.ts";
import type { IMessage } from "../models/message.ts";

type SyncHandler = (client: IClient | undefined, message: IMessage) => boolean;
type AsyncHandler = (client: IClient | undefined, message: IMessage) => Promise<boolean>;

export type Handler = SyncHandler | AsyncHandler;