import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { By, type WebDriver } from "selenium-webdriver";
import {
  buttonNamed,
  find,
  loginThroughUi,
  open,
  registerThroughUi,
  startBrowser,
  uniqueEmail,
  waitForPath,
} from "./support/browser";

describe("Account journeys", () => {
  let driver: WebDriver;
  const name = "Sam Tester";
  const email = uniqueEmail("e2e-auth");

  beforeAll(async () => {
    driver = await startBrowser();
  });

  afterAll(async () => {
    await driver?.quit();
  });

  it("a new user can register and lands on My Trips", async () => {
    await registerThroughUi(driver, name, email);

    expect(await waitForPath(driver, /^\/my-trips$/)).toBe("/my-trips");
  });

  it("a user can log out from their profile", async () => {
    await open(driver, "/profile");
    await (await find(driver, buttonNamed("Log out"))).click();

    expect(await waitForPath(driver, /^\/login$/)).toBe("/login");
  });

  it("a returning user can log in and is greeted on the home page", async () => {
    await loginThroughUi(driver, email);
    await waitForPath(driver, /^\/home$/);

    const heading = await find(driver, By.css("h1"));
    expect(await heading.getText()).toContain("Sam");
  });

  it("logging in with the wrong password shows an error and stays on login", async () => {
    await open(driver, "/profile");
    await (await find(driver, buttonNamed("Log out"))).click();
    await waitForPath(driver, /^\/login$/);

    await loginThroughUi(driver, email, "not-the-password");

    const alert = await find(driver, By.css("[role='alert']"));
    expect(await alert.getText()).not.toBe("");
    expect(new URL(await driver.getCurrentUrl()).pathname).toBe("/login");
  });
});
