import * as CF from 'cashfree-pg';
console.log('CF keys:', Object.keys(CF));
if (CF.Cashfree) {
    console.log('CF.Cashfree keys:', Object.keys(CF.Cashfree));
}
