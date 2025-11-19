import express from "express";
import type { IConfig } from "../../../config/index.ts";
import type { IRealm } from "../../../models/realm.ts";
import * as jose from "jose";
import { TextEncoder } from "util";
import pg from "pg";
require('dotenv').config();
import { authenticateToken } from "../../../services/checkForAuthToken/authMiddleWare.ts";
const secret = new TextEncoder().encode(process.env.JWT_SECRET);

// Create a new pool (connection pool)
const pgClient = new pg.Client({
	user: "",
	host: "",
	database: "",
	password: "",
	port: 5432,
});

await pgClient.connect();

export default ({
	config,
	realm,
}: {
	config: IConfig;
	realm: IRealm;
}): express.Router => {
	const app = express.Router();

	// Retrieve guaranteed random ID.
	app.get("/id", (_, res: express.Response) => {
		res.contentType("html");
		res.send(realm.generateClientId(config.generateClientId));
	});

	// Get a list of all peers for a key, enabled by the `allowDiscovery` flag.
	app.get("/peers", (_, res: express.Response) => {
		
		if (config.allow_discovery) {
			const clientsIds = realm.getClientsIds();

			res.send(clientsIds);
			return;
		}

		res.sendStatus(401);
		return;
	});

	app.use(express.json()); //fixing cors for authentication on web browsers
	app.post("/post", async (req, res, next) => {
		res.setHeader("Access-Control-Allow-Origin", "http://localhost:4000");
		res.setHeader(
			"Access-Control-Allow-Methods",
			"GET, POST, PUT, DELETE, OPTIONS",
		);
		res.setHeader(
			"Access-Control-Allow-Headers",
			"Content-Type, Authorization, Action",
		);
		res.setHeader("Access-Control-Allow-Credentials", "true");		
		// Requests for submitting stroke scale forms
		// Requests for logging in
		if (req.headers["action"] === "login") {
			// First check to make sure user isn't already logged in
			let result;
			let loggedIn = false;
			console.log('LOGIN REQUEST RECEIVED');
			

			if (!loggedIn) {
				let authenticated = false;
				try {
					result = await pgClient.query("SELECT login($1, $2)", [
						req.body.username,
						req.body.password,
					]);
					authenticated = true;
				} catch (error) {
					authenticated = false;

					res.status(401).send("Invalid username or password");
				}
				if (authenticated) {
					console.log("AUTHENTICATING");
					
					try {
						console.log("AUTHETNICATION HAS NOT FAILED BEFORE VERIFY");
						console.log("RESULTS ROW 0 is ",result.rows[0].login );
						const { payload, protectedHeader } = await jose.jwtVerify(
							result.rows[0].login,
							secret,
						);
						console.log("THIS IS EVEN AFTER THE SIGN VERIFICATION");
						//code changes to get it to run  adfaf
						//set sameSite to none
						res.cookie("authorization", result.rows[0].login, {
							httpOnly: true,
							sameSite: "none",
							secure: true,
							maxAge: 60 * 60 * 1000 * 24,
						});
						res.send('login successful');
						
					}
					catch (error) {
						loggedIn = false;
						authenticated = false;
						console.error('Token verification failed:', error.message);
					}

				}
			}
		}

		// Requests for creating accounts
		if (req.headers["action"] === "create") {
			let result;
			let accountUsed = false;
			try {
				result = await pgClient.query("SELECT create_account($1, $2)", [
					req.body.username,
					req.body.password,
				]);
			} catch (error) {
				accountUsed = true;
				res.send("Account already in use");
			}
			if (!accountUsed) {
				res.send("Account successfully created");
			}
		}
		else {
            // For all other actions within this /post route, apply authentication
            next();
        }
		
	});

	app.post("/post", authenticateToken, async (req, res)  => {
		
		const authenticatedUsername = req.body.username;

		if (req.headers["action"] === "submitStrokeScale") {
			let info = req.body;
			try {
					await pgClient.query("INSERT INTO basic_auth.stroke_scale_forms (patient_name, patient_dob, form_date, results, username) VALUES($1, $2, $3, $4, $5)", [
					info.patientName,
					info.patientDob,
					info.formDate,
					info.results,
					info.username
				]);
			        res.status(200).send('Form submitted successfully');
				} catch (error) {
					console.log(error);
					res.status(500).send('Error submitting form'); 
				}
		}

		// Requests for updating a form
		if (req.headers["action"] === "updateForm") {
			let info = req.body;
			try {
				await pgClient.query(
					`UPDATE basic_auth.stroke_scale_forms
					SET patient_name = $1, patient_dob = $2, form_date = $3, results = $4
					WHERE id = $5 AND username = $6`, 
					[
						info.patientName,
						info.patientDob,
						info.formDate,
						info.results,
						info.id, 
						info.username
					]
				);
				res.status(200).send('Form updated successfully');
			} catch (error) {
				console.log(error);
				res.status(500).send('Error updating form'); 
			}
		}

		// Requests for deleting a form
		if (req.headers["action"] === "deleteForm") {
			let info = req.body;
			try {
				await pgClient.query(
					`DELETE FROM basic_auth.stroke_scale_forms
					WHERE id = $1 AND username = $2`, 
					[
						info.id,
						info.username
					]
				);
				res.status(200).send('Form deleted successfully');
			} catch (error) {
				console.log(error);
				res.status(500).send('Error deleting form'); 
			}
		}
		
		// Requests for obtaining patient files
		if (req.headers["action"] === "getForms") {
			let info = req.body;
			let result;
			try {
				result = await pgClient.query("SELECT * FROM basic_auth.stroke_scale_forms WHERE patient_name = $1 AND patient_dob = ($2)", [
					info.patientName,
					info.patientDob
				]);
				res.send(result.rows);
			} catch (error) {
				console.log(error);
			}
		}

		// Requests for getting stroke scale forms filled out by current user 
		if (req.headers["action"] === "getUsersForms") {
			let info = req.body;
			let result;
			try {
				result = await pgClient.query(
					"SELECT * FROM basic_auth.stroke_scale_forms WHERE username = $1 ORDER BY form_date DESC", 
					[info.username]
				);
				res.send(result.rows); // Send back the rows
			} catch (error) {
				console.log(error);
				res.status(500).send('Database error');
			}
		}

		// Changing online status to being online
		if (req.headers["action"] === "online") {
			await pgClient.query("SELECT set_user_online($1, $2)", [
				req.body.username,
				req.body.id,
			]);
			res.send(`User ${req.body.username} has id ${req.body.id}`);
		}
	});
	return app;
};

// Function for changing status to offline
export async function goOffline(id: string) {
	try {
		await pgClient.query("SELECT set_user_offline($1)", [id]);
	} catch (error) {
		console.log(error);
	}
}
