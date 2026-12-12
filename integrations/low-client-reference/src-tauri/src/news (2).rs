// Launcher news, read from the repository (no server needed). Newest first, max 10.

use crate::error::AppResult;
use reqwest::Client;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

// Empty = no news source (LOW CLIENT ships without one). Set your own raw JSON URL to enable.
const NEWS_URL: &str = "";

#[derive(Serialize, Deserialize, Clone)]
pub struct NewsItem {
    pub id: String,
    pub date: String,
    pub title: HashMap<String, String>,
    pub body: HashMap<String, String>,
    #[serde(default)]
    pub url: Option<String>,
}

pub async fn fetch(http: &Client) -> AppResult<Vec<NewsItem>> {
    if NEWS_URL.is_empty() {
        return Ok(Vec::new());
    }
    let mut items: Vec<NewsItem> = http.get(NEWS_URL).send().await?.error_for_status()?.json().await?;
    items.sort_by(|a, b| b.date.cmp(&a.date));
    items.truncate(10);
    // Only https links are opened from the launcher.
    for i in &mut items {
        if i.url.as_deref().map(|u| !u.starts_with("https://")).unwrap_or(false) {
            i.url = None;
        }
    }
    Ok(items)
}
