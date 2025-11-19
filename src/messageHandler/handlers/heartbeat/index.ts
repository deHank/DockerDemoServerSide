import type { IClient } from "../../../models/client.ts";

export const HeartbeatHandler = (client: IClient | undefined): boolean => {
	if (client) {
		const nowTime = new Date().getTime();
		client.setLastPing(nowTime);
	}

	//console.log("called heartbeat handler");

	return true;
};
