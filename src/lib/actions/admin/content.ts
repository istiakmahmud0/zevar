"use server";

import { z } from "zod";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  heroSlides,
  homepageSections,
  megaMenuGroups,
  megaMenuLinks,
  megaMenuPromos,
  megaMenus,
  pages,
  siteSettings,
} from "@/db/schema";
import { slugify } from "@/lib/utils";
import { assertAdminSession } from "./session";
import { pgFriendlyError, revalidateStore, zodMessage } from "./shared";
import {
  HOMEPAGE_SECTION_TYPES,
  type ActionState,
} from "./types";

const UNAUTH: ActionState = { error: "Your session expired. Please sign in again." };

/* ------------------------- homepage sections ------------------------- */

const sectionSchema = z.object({
  id: z.number().int().positive().optional(),
  type: z.enum(HOMEPAGE_SECTION_TYPES, { error: "Choose a valid section type." }),
  title: z.string().trim().max(200).nullable(),
  subtitle: z.string().trim().max(255).nullable(),
  config: z.record(z.string(), z.unknown()),
  sortOrder: z.number().int("Sort order must be a whole number."),
  isActive: z.boolean(),
});

export async function saveHomepageSection(payload: unknown): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  const parsed = sectionSchema.safeParse(payload);
  if (!parsed.success) return { error: zodMessage(parsed.error) };
  const d = parsed.data;

  try {
    const values = {
      type: d.type,
      title: d.title || null,
      subtitle: d.subtitle || null,
      config: d.config ?? {},
      sortOrder: d.sortOrder,
      isActive: d.isActive,
    };
    if (d.id != null) {
      const updated = await db
        .update(homepageSections)
        .set(values)
        .where(eq(homepageSections.id, d.id))
        .returning({ id: homepageSections.id });
      if (!updated.length) return { error: "Section not found." };
    } else {
      await db.insert(homepageSections).values(values);
    }
  } catch {
    return { error: "Could not save the section." };
  }

  revalidateStore();
  return { success: d.id != null ? "Section updated." : "Section added." };
}

export async function deleteHomepageSection(id: number): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  await db.delete(homepageSections).where(eq(homepageSections.id, id));
  revalidateStore();
  return { success: "Section removed." };
}

export async function toggleHomepageSection(id: number, next: boolean): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  await db.update(homepageSections).set({ isActive: next }).where(eq(homepageSections.id, id));
  revalidateStore();
  return {};
}

/** Swap sortOrder with the neighbouring section (dir = up | down). */
export async function moveHomepageSection(id: number, dir: "up" | "down"): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  const rows = await db
    .select({ id: homepageSections.id, sortOrder: homepageSections.sortOrder })
    .from(homepageSections)
    .orderBy(asc(homepageSections.sortOrder), asc(homepageSections.id));
  const index = rows.findIndex((r) => r.id === id);
  if (index < 0) return { error: "Section not found." };
  const target = dir === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= rows.length) return {};

  // Normalize to index-based order then swap neighbours.
  const ids = rows.map((r) => r.id);
  [ids[index], ids[target]] = [ids[target], ids[index]];
  for (let i = 0; i < ids.length; i++) {
    await db.update(homepageSections).set({ sortOrder: i }).where(eq(homepageSections.id, ids[i]));
  }

  revalidateStore();
  return {};
}

/* ---------------------------- hero slides ---------------------------- */

const heroSchema = z.object({
  id: z.number().int().positive().optional(),
  eyebrow: z.string().trim().max(120).nullable(),
  title: z.string().trim().min(2, "Slide title is required.").max(200),
  subtitle: z.string().trim().max(255).nullable(),
  ctaLabel: z.string().trim().min(1, "CTA label is required.").max(60),
  ctaUrl: z.string().trim().min(1, "CTA link is required.").max(255),
  image: z.string().trim().min(1, "Upload a slide image."),
  mobileImage: z.string().trim().nullable(),
  sortOrder: z.number().int("Sort order must be a whole number."),
  isActive: z.boolean(),
});

export async function saveHeroSlide(payload: unknown): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  const parsed = heroSchema.safeParse(payload);
  if (!parsed.success) return { error: zodMessage(parsed.error) };
  const d = parsed.data;

  try {
    const values = {
      eyebrow: d.eyebrow || null,
      title: d.title,
      subtitle: d.subtitle || null,
      ctaLabel: d.ctaLabel,
      ctaUrl: d.ctaUrl,
      image: d.image,
      mobileImage: d.mobileImage || null,
      sortOrder: d.sortOrder,
      isActive: d.isActive,
    };
    if (d.id != null) {
      const updated = await db
        .update(heroSlides)
        .set(values)
        .where(eq(heroSlides.id, d.id))
        .returning({ id: heroSlides.id });
      if (!updated.length) return { error: "Slide not found." };
    } else {
      await db.insert(heroSlides).values(values);
    }
  } catch {
    return { error: "Could not save the slide." };
  }

  revalidateStore();
  return { success: d.id != null ? "Slide updated." : "Slide added." };
}

export async function deleteHeroSlide(id: number): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  await db.delete(heroSlides).where(eq(heroSlides.id, id));
  revalidateStore();
  return { success: "Slide removed." };
}

export async function toggleHeroSlide(id: number, next: boolean): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  await db.update(heroSlides).set({ isActive: next }).where(eq(heroSlides.id, id));
  revalidateStore();
  return {};
}

/* ---------------------------- mega menus ---------------------------- */

const menuSchema = z.object({
  id: z.number().int().positive().optional(),
  title: z.string().trim().min(1, "Menu title is required.").max(80),
  url: z.string().trim().min(1, "Menu link is required.").max(255),
  sortOrder: z.number().int(),
  isActive: z.boolean(),
});

export async function saveMegaMenu(payload: unknown): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  const parsed = menuSchema.safeParse(payload);
  if (!parsed.success) return { error: zodMessage(parsed.error) };
  const d = parsed.data;
  try {
    const values = { title: d.title, url: d.url, sortOrder: d.sortOrder, isActive: d.isActive };
    if (d.id != null) {
      const updated = await db
        .update(megaMenus)
        .set(values)
        .where(eq(megaMenus.id, d.id))
        .returning({ id: megaMenus.id });
      if (!updated.length) return { error: "Menu not found." };
    } else {
      await db.insert(megaMenus).values(values);
    }
  } catch {
    return { error: "Could not save the menu." };
  }
  revalidateStore();
  return { success: d.id != null ? "Menu updated." : "Menu created." };
}

export async function deleteMegaMenu(id: number): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  await db.delete(megaMenus).where(eq(megaMenus.id, id));
  revalidateStore();
  return { success: "Menu deleted." };
}

export async function toggleMegaMenu(id: number, next: boolean): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  await db.update(megaMenus).set({ isActive: next }).where(eq(megaMenus.id, id));
  revalidateStore();
  return {};
}

const groupSchema = z.object({
  id: z.number().int().positive().optional(),
  menuId: z.number().int().positive(),
  title: z.string().trim().min(1, "Group title is required.").max(120),
  sortOrder: z.number().int(),
});

export async function saveMegaGroup(payload: unknown): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  const parsed = groupSchema.safeParse(payload);
  if (!parsed.success) return { error: zodMessage(parsed.error) };
  const d = parsed.data;
  try {
    const values = { menuId: d.menuId, title: d.title, sortOrder: d.sortOrder };
    if (d.id != null) {
      const updated = await db
        .update(megaMenuGroups)
        .set(values)
        .where(eq(megaMenuGroups.id, d.id))
        .returning({ id: megaMenuGroups.id });
      if (!updated.length) return { error: "Group not found." };
    } else {
      await db.insert(megaMenuGroups).values(values);
    }
  } catch {
    return { error: "Could not save the group." };
  }
  revalidateStore();
  return { success: d.id != null ? "Group updated." : "Group added." };
}

export async function deleteMegaGroup(id: number): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  await db.delete(megaMenuGroups).where(eq(megaMenuGroups.id, id));
  revalidateStore();
  return { success: "Group deleted." };
}

/** Swap sortOrder with the neighbouring group inside a menu. */
export async function moveMegaGroup(menuId: number, id: number, dir: "up" | "down"): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  const rows = await db
    .select({ id: megaMenuGroups.id })
    .from(megaMenuGroups)
    .where(eq(megaMenuGroups.menuId, menuId))
    .orderBy(asc(megaMenuGroups.sortOrder), asc(megaMenuGroups.id));
  const index = rows.findIndex((r) => r.id === id);
  if (index < 0) return { error: "Group not found." };
  const target = dir === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= rows.length) return {};
  const ids = rows.map((r) => r.id);
  [ids[index], ids[target]] = [ids[target], ids[index]];
  for (let i = 0; i < ids.length; i++) {
    await db.update(megaMenuGroups).set({ sortOrder: i }).where(eq(megaMenuGroups.id, ids[i]));
  }
  revalidateStore();
  return {};
}

const linkSchema = z.object({
  id: z.number().int().positive().optional(),
  groupId: z.number().int().positive(),
  label: z.string().trim().min(1, "Link label is required.").max(140),
  url: z.string().trim().min(1, "Link URL is required.").max(255),
  colorHex: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Color must be a hex value like #C6A15B.")
    .nullable(),
  sortOrder: z.number().int(),
});

export async function saveMegaLink(payload: unknown): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  const parsed = linkSchema.safeParse(payload);
  if (!parsed.success) return { error: zodMessage(parsed.error) };
  const d = parsed.data;
  try {
    const values = {
      groupId: d.groupId,
      label: d.label,
      url: d.url,
      colorHex: d.colorHex || null,
      sortOrder: d.sortOrder,
    };
    if (d.id != null) {
      const updated = await db
        .update(megaMenuLinks)
        .set(values)
        .where(eq(megaMenuLinks.id, d.id))
        .returning({ id: megaMenuLinks.id });
      if (!updated.length) return { error: "Link not found." };
    } else {
      await db.insert(megaMenuLinks).values(values);
    }
  } catch {
    return { error: "Could not save the link." };
  }
  revalidateStore();
  return { success: d.id != null ? "Link updated." : "Link added." };
}

export async function deleteMegaLink(id: number): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  await db.delete(megaMenuLinks).where(eq(megaMenuLinks.id, id));
  revalidateStore();
  return { success: "Link removed." };
}

export async function moveMegaLink(groupId: number, id: number, dir: "up" | "down"): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  const rows = await db
    .select({ id: megaMenuLinks.id })
    .from(megaMenuLinks)
    .where(eq(megaMenuLinks.groupId, groupId))
    .orderBy(asc(megaMenuLinks.sortOrder), asc(megaMenuLinks.id));
  const index = rows.findIndex((r) => r.id === id);
  if (index < 0) return { error: "Link not found." };
  const target = dir === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= rows.length) return {};
  const ids = rows.map((r) => r.id);
  [ids[index], ids[target]] = [ids[target], ids[index]];
  for (let i = 0; i < ids.length; i++) {
    await db.update(megaMenuLinks).set({ sortOrder: i }).where(eq(megaMenuLinks.id, ids[i]));
  }
  revalidateStore();
  return {};
}

const promoSchema = z.object({
  id: z.number().int().positive().optional(),
  menuId: z.number().int().positive(),
  title: z.string().trim().min(1, "Promo title is required.").max(160),
  ctaLabel: z.string().trim().min(1, "CTA label is required.").max(60),
  url: z.string().trim().min(1, "Promo link is required.").max(255),
  image: z.string().trim().min(1, "Upload a promo image."),
  sortOrder: z.number().int(),
});

export async function saveMegaPromo(payload: unknown): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  const parsed = promoSchema.safeParse(payload);
  if (!parsed.success) return { error: zodMessage(parsed.error) };
  const d = parsed.data;
  try {
    const values = {
      menuId: d.menuId,
      title: d.title,
      ctaLabel: d.ctaLabel,
      url: d.url,
      image: d.image,
      sortOrder: d.sortOrder,
    };
    if (d.id != null) {
      const updated = await db
        .update(megaMenuPromos)
        .set(values)
        .where(eq(megaMenuPromos.id, d.id))
        .returning({ id: megaMenuPromos.id });
      if (!updated.length) return { error: "Promo not found." };
    } else {
      await db.insert(megaMenuPromos).values(values);
    }
  } catch {
    return { error: "Could not save the promo." };
  }
  revalidateStore();
  return { success: d.id != null ? "Promo updated." : "Promo added." };
}

export async function deleteMegaPromo(id: number): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  await db.delete(megaMenuPromos).where(eq(megaMenuPromos.id, id));
  revalidateStore();
  return { success: "Promo removed." };
}

/* --------------------------- announcement --------------------------- */

const announcementSchema = z.object({
  messages: z
    .array(z.string().trim().min(2, "Announcement messages cannot be empty."))
    .min(1, "Add at least one announcement message.")
    .max(6, "Keep the announcement bar to at most 6 messages."),
  speedSeconds: z.number().int().min(3, "Rotation speed must be at least 3 seconds.").max(30),
});

export async function saveAnnouncement(payload: unknown): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  const parsed = announcementSchema.safeParse(payload);
  if (!parsed.success) return { error: zodMessage(parsed.error) };

  try {
    await db
      .insert(siteSettings)
      .values({ key: "announcement", value: parsed.data })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: { value: parsed.data, updatedAt: new Date() },
      });
  } catch {
    return { error: "Could not save the announcement bar." };
  }

  revalidateStore();
  return { success: "Announcement bar updated." };
}

/* ----------------------------- CMS pages ----------------------------- */

const pageSchema = z.object({
  id: z.number().int().positive().optional(),
  title: z.string().trim().min(2, "Page title is required.").max(200),
  slug: z.string().trim().min(1, "Slug is required.").max(220),
  content: z.string().max(50000),
  isActive: z.boolean(),
});

export async function saveCmsPage(payload: unknown): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  const parsed = pageSchema.safeParse(payload);
  if (!parsed.success) return { error: zodMessage(parsed.error) };
  const d = parsed.data;

  try {
    const values = {
      title: d.title,
      slug: slugify(d.slug),
      content: d.content,
      isActive: d.isActive,
      updatedAt: new Date(),
    };
    if (d.id != null) {
      const updated = await db
        .update(pages)
        .set(values)
        .where(eq(pages.id, d.id))
        .returning({ id: pages.id });
      if (!updated.length) return { error: "Page not found." };
    } else {
      await db.insert(pages).values(values);
    }
  } catch (e) {
    return { error: pgFriendlyError(e, "page") ?? "Could not save the page." };
  }

  revalidateStore();
  return { success: d.id != null ? "Page updated." : "Page created." };
}

export async function deleteCmsPage(id: number): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  await db.delete(pages).where(eq(pages.id, id));
  revalidateStore();
  return { success: "Page deleted." };
}

export async function toggleCmsPage(id: number, next: boolean): Promise<ActionState> {
  if (!(await assertAdminSession())) return UNAUTH;
  await db.update(pages).set({ isActive: next }).where(eq(pages.id, id));
  revalidateStore();
  return {};
}
