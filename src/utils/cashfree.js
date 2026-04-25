import { Cashfree } from 'cashfree-pg';

const isProduction = process.env.CASHFREE_ENVIRONMENT === 'PROD';

const clientId = isProduction ? process.env.CASHFREE_CLIENT_ID : process.env.CASHFREE_CLIENT_ID_TEST;
const clientSecret = isProduction ? process.env.CASHFREE_SECRET_KEY : process.env.CASHFREE_SECRET_KEY_TEST;
const environment = isProduction ? "PRODUCTION" : "SANDBOX";

const cashfree = new Cashfree(environment, clientId, clientSecret);

export default cashfree;
