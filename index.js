import express from 'express';
import {Registry, Gauge} from 'prom-client';
import {GameDig} from "gamedig";

GameDig.query({
    type: 'battlefield4',
    host: '131.196.199.123',
    port: 25206,
}).then((state) => {
    console.log(JSON.stringify(state, null, 2));
}).catch((e) => {
    console.log(e);
});

const app = express();
const port = process.env.PORT || 9464;

const serverHost = '131.196.199.123'
const serverPort = 25206;
const serverAddress = `${serverHost}:${serverPort}`;

const register = new Registry();

async function getServerData() {
    return await GameDig.query({
        type: 'battlefield4',
        host: serverHost,
        port: serverPort,
    })
}

// Create gauges per server
const playerKill = new Gauge({
    name: 'bf4_server_player_kill',
    help: 'Player data',
    labelNames: ['serverAddress', 'name', 'team', 'squad']
});
const playerDeath = new Gauge({
    name: 'bf4_server_player_death',
    help: 'Player data',
    labelNames: ['serverAddress', 'name', 'team', 'squad']
});
const playerScore = new Gauge({
    name: 'bf4_server_player_score',
    help: 'Player data',
    labelNames: ['serverAddress', 'name', 'team', 'squad']
});
const playerRank = new Gauge({
    name: 'bf4_server_player_rank',
    help: 'Player data',
    labelNames: ['serverAddress', 'name', 'team', 'squad']
});
const playerPing = new Gauge({
    name: 'bf4_server_player_ping',
    help: 'Player data',
    labelNames: ['serverAddress', 'name', 'team', 'squad']
});

const serverTickets = new Gauge({
    name: 'bf4_server_tickets',
    help: 'Tickets remaining on the server',
    labelNames: ['serverAddress', 'team']
});
const serverUptime = new Gauge({
    name: 'bf4_server_uptime',
    help: 'Server uptime in seconds',
    labelNames: ['serverAddress']
});
const serverRoundtime = new Gauge({
    name: 'bf4_server_roundtime',
    help: 'Round time in seconds',
    labelNames: ['serverAddress']
});



register.registerMetric(playerKill);
register.registerMetric(playerDeath);
register.registerMetric(playerScore);
register.registerMetric(playerRank);
register.registerMetric(playerPing);
register.registerMetric(serverTickets);
register.registerMetric(serverUptime);
register.registerMetric(serverRoundtime);

async function updateMetrics() {
    const data = await getServerData();

    playerKill.reset()
    playerDeath.reset();
    playerScore.reset();
    playerRank.reset();
    playerPing.reset();
    serverTickets.reset();

    for (const player of data.players) {
        const data = player.raw;
        const labels = [serverAddress, player.name, data.team, data.squad];

        playerKill.labels(...labels).set(data.kills);
        playerDeath.labels(...labels).set(data.deaths);
        playerScore.labels(...labels).set(data.score);
        playerRank.labels(...labels).set(data.rank);
        playerPing.labels(...labels).set(data.ping);
    }

    serverTickets.labels(serverAddress, '1').set(data.raw.teams?.[0]?.tickets || -1);
    serverTickets.labels(serverAddress, '2').set(data.raw.teams?.[1]?.tickets || -1);
    serverUptime.labels(serverAddress).set(data.raw.uptime);
    serverRoundtime.labels(serverAddress).set(data.raw.roundtime);
}

// /metrics endpoint
app.get('/metrics', async (req, res) => {
    await updateMetrics();

    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
});

app.listen(port, () => {
    console.log(`http://localhost:${port}/metrics`);
});