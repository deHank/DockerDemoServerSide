// authMiddleware.ts
import * as jose from "jose";
import { TextEncoder } from "util";
import type { Request, Response, NextFunction } from 'express';
import type { IncomingMessage } from "node:http";
require('dotenv').config();

const secret = new TextEncoder().encode(process.env.JWT_SECRET);

// Extend the Request type to include the 'user' property
declare global {
    namespace Express {
        interface Request {
            user?: {
                username: string;
                // Add any other properties you expect in your JWT payload
                id?: string;
                // etc.
            };
        }
    }
}


export async function authenticateToken(req: IncomingMessage, res: Response, next: NextFunction) {
    //console.log("attempting to use https headers", req.headers);

    const headers = req.headers;
    var cookieValue = headers.cookie?.substring(14);
    if(req.headers){
        
        //console.log("auth headers are included in the post request", cookieValue);
        
    }

    try {
        await jose.jwtVerify(
            cookieValue!,
            secret,
        );
        //console.log("succesfully validate")
        next();
    }
    catch (error) {
			
        console.error('Token verification failed:', error);
    }
}