import * as pulumi from "@pulumi/pulumi";
import * as docker from "@pulumi/docker";

const stack = pulumi.getStack();

const config = new pulumi.Config();

const frontendPort = config.requireNumber("frontendPort");
const backendPort = config.requireNumber("backendPort");
const mongoPort = config.requireNumber("mongoPort");

const mongoHost = config.require("mongoHost");
const database = config.require("database");
const nodeEnvironment = config.require("nodeEnvironment");
const protocol = config.require("protocol");

const network = new docker.Network("network", {
    name: `services-${stack}`,
});

const backendImage = new docker.RemoteImage("backendImage", {
    name: "pulumi/tutorial-pulumi-fundamentals-backend:latest",
});

const frontendImage = new docker.RemoteImage("frontendImage", {
    name: "pulumi/tutorial-pulumi-fundamentals-frontend:latest",
});

const mongoImage = new docker.RemoteImage("mongoImage", {
    name: "pulumi/tutorial-pulumi-fundamentals-database:latest",
});

const mongoContainer = new docker.Container("mongoContainer", {
    image: mongoImage.repoDigest,
    name: `mongo-${stack}`,
    ports: [{
        internal: mongoPort,
        external: mongoPort,
    }],
    networksAdvanced: [{
        name: network.name,
        aliases: ["mongo"],
    }],
});

const backendContainer = new docker.Container("backendContainer", {
    image: backendImage.repoDigest,
    name: `backend-${stack}`,
    ports: [{
        internal: backendPort,
        external: backendPort,
    }],
    envs: [
        `DATABASE_HOST=${mongoHost}`,
        `DATABASE_NAME=${database}`,
        `NODE_ENV=${nodeEnvironment}`,
    ],
    networksAdvanced: [{
        name: network.name,
    }],
}, { dependsOn: [mongoContainer] });

const frontendContainer = new docker.Container("frontendContainer", {
    image: frontendImage.repoDigest,
    name: `frontend-${stack}`,
    ports: [{
        internal: frontendPort,
        external: frontendPort,
    }],
    envs: [
        `PORT=${frontendPort}`,
        `HTTP_PROXY=backend-${stack}:${backendPort}`,
        `PROXY_PROTOCOL=${protocol}`,
    ],
    networksAdvanced: [{
        name: network.name,
    }],
});