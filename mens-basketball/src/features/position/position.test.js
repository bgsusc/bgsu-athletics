import {SPORT} from '../../sport.config.js';
const last=SPORT.positions[SPORT.positions.length-1];
export async function verify(page){await page.locator('#page-position .pos-tab').filter({hasText:new RegExp(`^${last}$`)}).click();}
