import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { By, until, type WebDriver } from "selenium-webdriver";
import {
  clickButton,
  find,
  open,
  registerThroughUi,
  startBrowser,
  textOnPage,
  type,
  uniqueEmail,
  waitForPath,
} from "./support/browser";

describe("Trip planning journey", () => {
  let driver: WebDriver;
  let tripPath: string;
  const tripName = `E2E Japan ${Date.now()}`;
  const activityTitle = "Visit Senso-ji";

  beforeAll(async () => {
    driver = await startBrowser();
    await registerThroughUi(driver, "Riley Planner", uniqueEmail("e2e-trip"));
  });

  afterAll(async () => {
    await driver?.quit();
  });

  it("creates a trip through the three-step wizard", async () => {
    await open(driver, "/create-trip");

    // Step 1: basics
    await type(driver, By.id("trip-destination"), "Tokyo");
    await type(driver, By.id("trip-name"), tripName);
    // Trip dates are DD/MM/YYYY text fields, so they can be typed directly.
    await type(driver, By.id("trip-start"), "01/12/2026");
    await type(driver, By.id("trip-end"), "07/12/2026");
    await clickButton(driver, "Continue");

    // The destination is checked against an online map service. If it can't
    // be confirmed, the form offers to keep it anyway.
    const nextStep = await driver.wait(
      until.elementLocated(
        By.xpath(`//input[@id="invite-search"] | //button[contains(., "keep")]`),
      ),
      20_000,
    );
    if ((await nextStep.getTagName()) === "button") {
      await nextStep.click();
    }

    // Step 2: invite people (skipped)
    await clickButton(driver, "Skip for now");

    // Step 3: privacy, keep the default (private) and create
    await clickButton(driver, "Create trip");

    tripPath = await waitForPath(driver, /^\/trip\/\d+$/);
    expect(await (await find(driver, textOnPage(tripName))).isDisplayed()).toBe(true);
  });

  it("adds an activity that then shows in the itinerary", async () => {
    await open(driver, tripPath);
    await clickButton(driver, "Add activity");

    const titleInput = By.xpath(
      `//label[.//span[contains(normalize-space(.), "Activity title")]]//input`,
    );
    await type(driver, titleInput, activityTitle);
    // The activity date is a DD/MM/YYYY text field, so it can be typed directly.
    await type(
      driver,
      By.xpath(`//label[.//span[starts-with(normalize-space(.), "Date")]]//input`),
      "02/12/2026",
    );
    const form = await find(driver, By.xpath(`//form[.//input][.//button[@type="submit"]]`));
    await (await find(driver, By.css("form button[type='submit']"))).click();

    // The form is removed once the activity has been saved.
    await driver.wait(until.stalenessOf(form), 15_000, "activity form never closed");
    await clickButton(driver, "Itinerary");

    expect(await (await find(driver, textOnPage(activityTitle))).isDisplayed()).toBe(true);
  });

  it("lists the new trip on My Trips", async () => {
    await open(driver, "/my-trips");

    expect(await (await find(driver, textOnPage(tripName))).isDisplayed()).toBe(true);
  });
});
