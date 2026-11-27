import {SPORT} from '../../sport.config.js';
export async function verify(page){await page.locator(`#rf-${SPORT.positions[0]}`).click();}
