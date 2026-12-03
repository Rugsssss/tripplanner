// Shared Selenium helpers for the end-to-end tests.
//
// The tests drive a real Chrome window against the running app, so the
// frontend (default http://localhost:5173) and the backend must both be up.
// Set HEADED=1 to watch the browser instead of running it headless.

import { Builder, By, until, type WebDriver, type WebElement } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";

export const BASE_URL = process.env.E2E_BASE_URL ?? "http://localhost:5173";
export const PASSWORD = "Password123!";

const WAIT_MS = 15_000;

export async function startBrowser(): Promise<WebDriver> {
  const options = new chrome.Options().addArguments("--window-size=1400,1000");
  if (!process.env.HEADED) {
    options.addArguments("--headless=new");
  }

  return new Builder().forBrowser("chrome").setChromeOptions(options).build();
}

export function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}@example.com`;
}

export async function open(driver: WebDriver, path: string): Promise<void> {
  await driver.get(`${BASE_URL}${path}`);
}

export async function waitForPath(driver: WebDriver, pattern: RegExp): Promise<string> {
  await driver.wait(
    async () => pattern.test(new URL(await driver.getCurrentUrl()).pathname),
    WAIT_MS,
    `URL never matched ${pattern}`,
  );
  return new URL(await driver.getCurrentUrl()).pathname;
}

export async function find(driver: WebDriver, locator: By): Promise<WebElement> {
  const element = await driver.wait(until.elementLocated(locator), WAIT_MS);
  await driver.wait(until.elementIsVisible(element), WAIT_MS);
  return element;
}

export async function type(driver: WebDriver, locator: By, text: string): Promise<void> {
  const element = await find(driver, locator);
  await element.clear();
  await element.sendKeys(text);
}

export async function clickButton(driver: WebDriver, label: string): Promise<void> {
  const button = await find(driver, buttonNamed(label));
  await driver.wait(until.elementIsEnabled(button), WAIT_MS);
  // Centre it first; scrolled to the top it sits under the sticky header.
  await driver.executeScript("arguments[0].scrollIntoView({ block: 'center' });", button);
  await button.click();
}

export function buttonNamed(label: string): By {
  return By.xpath(`//button[normalize-space(.)="${label}"]`);
}

// The innermost element containing the text, so the visibility check is
// done on the element the user would actually see.
export function textOnPage(text: string): By {
  const contains = `contains(normalize-space(.), "${text}")`;
  return By.xpath(`//body//*[${contains} and not(.//*[${contains}])]`);
}

export async function registerThroughUi(
  driver: WebDriver,
  name: string,
  email: string,
): Promise<void> {
  await open(driver, "/register");
  await type(driver, By.id("name"), name);
  await type(driver, By.id("email"), email);
  await type(driver, By.id("password"), PASSWORD);
  await (await find(driver, By.css("button[type='submit']"))).click();
  await waitForPath(driver, /^\/my-trips$/);
}

export async function loginThroughUi(
  driver: WebDriver,
  email: string,
  password = PASSWORD,
): Promise<void> {
  await open(driver, "/login");
  await type(driver, By.id("email"), email);
  await type(driver, By.id("password"), password);
  await (await find(driver, By.css("button[type='submit']"))).click();
}
