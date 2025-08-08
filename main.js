// ✅ Firebase v8 config
var firebaseConfig = {
  apiKey: "AIzaSyCgVO9EX3wqntLxO3_brHsnUYeUbgp5jSo",
  authDomain: "socialtree-7389f.firebaseapp.com",
  projectId: "socialtree-7389f",
  storageBucket: "socialtree-7389f.firebasestorage.app",
  messagingSenderId: "295962213573",
  appId: "1:295962213573:web:262786a7966641a95684ac"
};
firebase.initializeApp(firebaseConfig);
var db = firebase.firestore();
var auth = firebase.auth();
var provider = new firebase.auth.GoogleAuthProvider();

var currentUser = null;
var linkMap = {};

// ✅ Menu toggle
window.toggleMenu = function () {
  document.getElementById("menuItems").classList.toggle("show");
};

window.signIn = function () {
  if (auth.currentUser) {
    alert("Already signed in as " + auth.currentUser.displayName);
    return;
  }

  // Detect if mobile
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  if (isMobile) {
    // Mobile: use redirect
    auth.signInWithRedirect(provider);
    auth.getRedirectResult()
      .then(result => {
        if (result.user) {
          currentUser = result.user;
          loadUserData(currentUser.uid);
          document.getElementById("signInBtn").style.display = "none";
          document.getElementById("signOutBtn").style.display = "block";
          const shareURL = `${window.location.origin}/?uid=${currentUser.uid}`;
          document.getElementById("share-link").innerText = "Your Share Link: " + shareURL;
          alert("Signed in as " + currentUser.displayName);
        }
      })
      .catch(err => {
        console.error(err);
        alert("Sign-in failed: " + err.message);
      });
  } else {
    // Desktop: use popup
    auth.signInWithPopup(provider)
      .then(result => {
        currentUser = result.user;
        loadUserData(currentUser.uid);
        document.getElementById("signInBtn").style.display = "none";
        document.getElementById("signOutBtn").style.display = "block";
        const shareURL = `${window.location.origin}/?uid=${currentUser.uid}`;
        document.getElementById("share-link").innerText = "Your Share Link: " + shareURL;
        alert("Signed in as " + currentUser.displayName);
      })
      .catch(err => {
        console.error(err);
        alert("Sign-in failed: " + err.message);
      });
  }
};

// ✅ Sign Out
window.signOut = function () {
  auth.signOut().then(() => {
    location.reload();
  });
};

// ✅ Save Profile (name + photo + links)
window.saveProfile = function () {
  if (!currentUser) return alert("Please sign in first!");

  const name = document.getElementById("set-name").value;
  const file = document.getElementById("upload-img").files[0];
  let imgURL = document.getElementById("profile-img").src;

  const saveToFirestore = () => {
    db.collection("users").doc(currentUser.uid).set({
      name: name,
      photoURL: imgURL,
      links: linkMap  // ✅ Always save the current links
    }).then(() => {
      alert("✅ Profile saved!");
      document.getElementById("username").innerText = name;
    }).catch(err => {
      console.error("❌ Failed to save profile:", err);
    });
  };

  if (file) {
    const reader = new FileReader();
    reader.onload = function (e) {
      imgURL = e.target.result;
      document.getElementById("profile-img").src = imgURL;
      saveToFirestore();
    };
    reader.readAsDataURL(file);
  } else {
    saveToFirestore();
  }
};

// its save link, even if we refresh it
function saveLinksToFirestore() {
  if (!currentUser) return;
  db.collection("users").doc(currentUser.uid).update({
    links: linkMap
  }).catch(err => {
    console.error("❌ Failed to save links:", err);
  });
}


// ✅ Add New Link
window.addLink = function () {
  var platform = document.getElementById("platform").value.trim();
  var link = document.getElementById("link").value.trim();
  if (!platform || !link) return alert("Fill both fields");
  createLink(platform, link);
    linkMap[platform.toLowerCase()] = link;
  saveLinksToFirestore(); // ✅ save after adding

  document.getElementById("platform").value = "";
  document.getElementById("link").value = "";
};

// ✅ Create Link DOM
function createLink(platform, link) {
  const container = document.createElement("div");
  container.className = "link-item glow";

  const a = document.createElement("a");
  a.href = link;
  a.target = "_blank";

  const iconImg = document.createElement("img");
  iconImg.src = `icons/${platform.toLowerCase()}.png`;
  iconImg.alt = platform;
  iconImg.className = "icon";
  iconImg.onerror = function () {
    this.style.display = "none";
  };

  const label = document.createElement("span");
  label.innerText = platform;

  a.appendChild(iconImg);
  a.appendChild(label);

  const editBtn = document.createElement("button");
  editBtn.innerText = "✏️";
  editBtn.onclick = () => {
    const newPlatform = prompt("Edit platform name:", platform);
    const newLink = prompt("Edit link URL:", link);
    if (newPlatform && newLink) {
      delete linkMap[platform.toLowerCase()];
      linkMap[newPlatform.toLowerCase()] = newLink;
        renderLinks();
  saveLinksToFirestore(); // ✅ save after editing

    }
  };

  const deleteBtn = document.createElement("button");
  deleteBtn.innerText = "🗑️";
  deleteBtn.onclick = () => {
    if (confirm(`Delete ${platform}?`)) {
      delete linkMap[platform.toLowerCase()];
        renderLinks();
  saveLinksToFirestore(); // ✅ save after editing

    }
  };

  container.appendChild(a);
  if (currentUser) {
    container.appendChild(editBtn);
    container.appendChild(deleteBtn);
  }
  document.querySelector(".links").appendChild(container);
}

// ✅ Render All Links
function renderLinks() {
  document.querySelector(".links").innerHTML = "";
  for (var platform in linkMap) {
    createLink(platform, linkMap[platform]);
  }
}

// ✅ Load User Data
function loadUserData(uid) {
  db.collection("users").doc(uid).get().then(doc => {
    if (doc.exists) {
      var data = doc.data();
      document.getElementById("username").innerText = data.name || "Unnamed";
      document.getElementById("set-name").value = data.name || "";
      document.getElementById("profile-img").src = data.photoURL || "";
      linkMap = data.links || {};
      renderLinks();
    }
  });
}

// ✅ On Page Load
window.onload = function () {
  const theme = localStorage.getItem("theme");
  if (theme === "light") document.body.classList.add("light");

  const uid = new URLSearchParams(window.location.search).get("uid");
  if (uid) {
    loadUserData(uid);
    document.getElementById("signInBtn").style.display = "none";
    return;
  }

  auth.onAuthStateChanged(function (user) {
    if (user) {
      currentUser = user;
      loadUserData(currentUser.uid);
      const shareURL = `${window.location.origin}/index.html?uid=${currentUser.uid}`;
      document.getElementById("share-link").innerText = "Your Share Link: " + shareURL;
      document.getElementById("signInBtn").style.display = "none";
      document.getElementById("signOutBtn").style.display = "block";
    }
  });

  document.getElementById("theme-toggle").addEventListener("click", function () {
    document.body.classList.toggle("light");
    localStorage.setItem("theme", document.body.classList.contains("light") ? "light" : "dark");
  });
};

// ✅ Contact Form Submission with EmailJS
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("contact-form");
  const successMsg = document.getElementById("form-success");
  const errorMsg = document.getElementById("form-failed");

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();

      // Hide previous messages safely
      if (successMsg) successMsg.style.display = "none";
      if (errorMsg) errorMsg.style.display = "none";

      // Send the form
      emailjs.sendForm("service_yn2o52b", "template_77ja90m", form)
        .then(() => {
          if (successMsg) successMsg.style.display = "block";
          if (errorMsg) errorMsg.style.display = "none";
          form.reset();

          setTimeout(() => {
            if (successMsg) successMsg.style.display = "none";
          }, 4000);
        }, (error) => {
          console.error("❌ EmailJS Error:", error);
          if (errorMsg) errorMsg.style.display = "block";
        });
    });
  }
});