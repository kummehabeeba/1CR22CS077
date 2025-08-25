import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardActions,
  CardHeader,
  TextField,
  Button,
  Typography,
  IconButton,
  Tooltip,
  List,
  ListItem,
  ListItemText,
  Divider,
  CircularProgress
} from "@mui/material";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import DeleteIcon from "@mui/icons-material/Delete";

// Simple logging middleware
function logEvent(message, context = {}) {
  console.log("[LOG]", { message, context });
}

// Replace these with your actual clientId/clientSecret
const CLIENT_ID = "d9cbb699-6a27-44a5-8d59-8b1befa816da";
const CLIENT_SECRET = "tvJaaaRSBeXcRXeM";

export default function App() {
  const [urls, setUrls] = useState([{ longUrl: "", shortcode: "", days: 30 }]);
  const [shortened, setShortened] = useState([]);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(false);

  // Authenticate and get access token
  useEffect(() => {
    const authenticate = async () => {
      try {
        const res = await fetch("http://20.244.56.144/evaluation-service/authenticate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clientId: CLIENT_ID, clientSecret: CLIENT_SECRET })
        });
        const data = await res.json();
        if (data.access_token) {
          setToken(data.access_token);
          logEvent("Authenticated successfully", { token: data.access_token });
        } else {
          console.error("Authentication failed:", data);
          alert("Authentication failed! Check console.");
        }
      } catch (err) {
        console.error("Authentication error:", err);
        alert("Authentication error! Check console.");
      }
    };
    authenticate();
  }, []);

  const handleChange = (idx, field, value) => {
    const updated = [...urls];
    updated[idx][field] = value;
    setUrls(updated);
  };

  const addRow = () => {
    if (urls.length >= 5) return;
    setUrls([...urls, { longUrl: "", shortcode: "", days: 30 }]);
  };

  const removeRow = (idx) => {
    setUrls(urls.filter((_, i) => i !== idx));
  };

  const shortenUrls = async () => {
    if (!token) {
      alert("Token not ready yet. Wait a few seconds.");
      return;
    }

    const valid = urls.filter((u) => u.longUrl.startsWith("http"));
    if (!valid.length) {
      alert("Please enter valid URLs starting with http/https");
      return;
    }

    setLoading(true);
    const results = [];
    try {
      for (let u of valid) {
        const res = await fetch("http://20.244.56.144/evaluation-service/shorten", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify({
            longUrl: u.longUrl,
            shortcode: u.shortcode,
            validityDays: u.days
          })
        });
        const data = await res.json();
        if (data.shortUrl) {
          results.push({ ...u, shortUrl: data.shortUrl });
        } else {
          console.error("Shortening failed for", u, data);
        }
      }
      setShortened(results);
      logEvent("shortened", { count: results.length });
    } catch (err) {
      console.error(err);
      alert("Failed to shorten URLs. Check console.");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    logEvent("copied", { text });
  };

  return (
    <div style={{ maxWidth: 800, margin: "20px auto" }}>
      <Typography variant="h4" gutterBottom>URL Shortener</Typography>

      {!token && (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <CircularProgress size={24} /> Authenticating...
        </div>
      )}

      <Card style={{ marginTop: 10 }}>
        <CardHeader title="Enter up to 5 URLs" />
        <CardContent>
          {urls.map((u, idx) => (
            <div key={idx} style={{ display: "flex", gap: 8, marginBottom: 12 }}>
              <TextField
                label="Original URL"
                fullWidth
                value={u.longUrl}
                onChange={(e) => handleChange(idx, "longUrl", e.target.value)}
              />
              <TextField
                label="Shortcode"
                value={u.shortcode}
                onChange={(e) => handleChange(idx, "shortcode", e.target.value)}
              />
              <TextField
                label="Days"
                type="number"
                value={u.days}
                onChange={(e) => handleChange(idx, "days", e.target.value)}
                style={{ width: 80 }}
              />
              <Tooltip title="Remove">
                <IconButton onClick={() => removeRow(idx)} disabled={urls.length === 1}>
                  <DeleteIcon />
                </IconButton>
              </Tooltip>
            </div>
          ))}
          <Button onClick={addRow} disabled={urls.length >= 5}>Add URL</Button>
        </CardContent>
        <CardActions>
          <Button variant="contained" onClick={shortenUrls} disabled={loading || !token}>
            {loading ? "Shortening..." : "Shorten"}
          </Button>
        </CardActions>
      </Card>

      {shortened.length > 0 && (
        <Card style={{ marginTop: 20 }}>
          <CardHeader title="Shortened URLs" />
          <CardContent>
            <List>
              {shortened.map((s, i) => (
                <React.Fragment key={i}>
                  <ListItem
                    secondaryAction={
                      <IconButton edge="end" onClick={() => copyToClipboard(s.shortUrl)}>
                        <ContentCopyIcon />
                      </IconButton>
                    }
                  >
                    <ListItemText
                      primary={s.shortUrl}
                      secondary={`→ ${s.longUrl} | Expires in ${s.days} days`}
                    />
                  </ListItem>
                  {i < shortened.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
