// ========================================
// HiNitu - Supabase
// ========================================

const SUPABASE_URL =
    "https://liguewjafwdxzeoycpfh.supabase.co";

const SUPABASE_KEY =
    "sb_publishable_F6u7Sg6Vp3NZWTekVtkhqw_48waYILO";

const supabaseClient =
    window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
    );

let currentUser = null;


// ========================================
// LOGIN
// ========================================

async function login() {

    const emailElement =
        document.getElementById("email");

    const passwordElement =
        document.getElementById("password");

    const errorElement =
        document.getElementById("error");

    if (!emailElement || !passwordElement) {
        return;
    }

    const email =
        emailElement.value.trim();

    const password =
        passwordElement.value;

    if (email === "" || password === "") {

        if (errorElement) {
            errorElement.innerText =
                "Please enter your email and password.";
        }

        return;
    }


    const { data, error } =
        await supabaseClient.auth.signInWithPassword({
            email: email,
            password: password
        });


    if (error) {

        console.error(error);

        if (errorElement) {
            errorElement.innerText =
                error.message;
        }

        return;
    }


    console.log("Login successful:", data);

    window.location.href =
        "welcome.html";
}


// ========================================
// LOGOUT
// ========================================

async function logout() {

    await supabaseClient.auth.signOut();

    window.location.href =
        "auth.html";
}


// ========================================
// LIKE
// ========================================

function likePost(button) {

    if (button.innerText.includes("Like")) {

        button.innerText =
            "❤️ Liked";

    } else {

        button.innerText =
            "❤️ Like";
    }
}


// ========================================
// GET CURRENT USER
// ========================================

async function getCurrentUser() {

    const {
        data: {
            user
        }
    } = await supabaseClient.auth.getUser();

    currentUser = user;

    return user;
}


// ========================================
// SEND MESSAGE
// ========================================

async function sendMessage() {

    const input =
        document.getElementById("message");

    if (!input) {
        return;
    }

    const text =
        input.value.trim();

    if (text === "") {
        return;
    }


    // Get logged-in user

    if (!currentUser) {

        await getCurrentUser();
    }


    if (!currentUser) {

        alert("Please login first.");

        window.location.href =
            "auth.html";

        return;
    }


    // Save message to Supabase

    const {
        data,
        error
    } = await supabaseClient
        .from("messages")
        .insert({
            sender: currentUser.email,
            message: text
        })
        .select()
        .single();


    if (error) {

        console.error(
            "Message error:",
            error
        );

        alert(
            "Message could not be sent."
        );

        return;
    }


    console.log(
        "Message sent:",
        data
    );


    // Clear input

    input.value = "";
}


// ========================================
// LOAD OLD MESSAGES
// ========================================

async function loadMessages() {

    const messagesBox =
        document.querySelector(".messages");

    if (!messagesBox) {
        return;
    }


    const user =
        await getCurrentUser();


    if (!user) {

        window.location.href =
            "auth.html";

        return;
    }


    const {
        data,
        error
    } = await supabaseClient
        .from("messages")
        .select("*")
        .order("created_at", {
            ascending: true
        });


    if (error) {

        console.error(
            "Load messages error:",
            error
        );

        return;
    }


    messagesBox.innerHTML = "";


    data.forEach(function(message) {

        displayMessage(message);

    });


    messagesBox.scrollTop =
        messagesBox.scrollHeight;
}


// ========================================
// DISPLAY MESSAGE
// ========================================

function displayMessage(msg) {

    const messagesBox =
        document.querySelector(".messages");

    if (!messagesBox) {
        return;
    }


    const messageElement =
        document.createElement("div");


    // Own message = right
    // Other person's message = left

    if (
        currentUser &&
        msg.sender === currentUser.email
    ) {

        messageElement.className =
            "message sent";

    } else {

        messageElement.className =
            "message received";
    }


    const time =
        new Date(msg.created_at)
            .toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit"
            });


    messageElement.innerHTML = `
        ${escapeHtml(msg.message)}
        <small>${time}</small>
    `;


    messagesBox.appendChild(
        messageElement
    );
}


// ========================================
// REAL-TIME CHAT
// ========================================

function startRealtimeChat() {

    supabaseClient
        .channel("hinitu-messages")

        .on(
            "postgres_changes",
            {
                event: "INSERT",
                schema: "public",
                table: "messages"
            },

            function(payload) {

                displayMessage(
                    payload.new
                );


                const messagesBox =
                    document.querySelector(".messages");


                if (messagesBox) {

                    messagesBox.scrollTop =
                        messagesBox.scrollHeight;
                }
            }
        )

        .subscribe();
}


// ========================================
// SECURITY
// ========================================

function escapeHtml(text) {

    const div =
        document.createElement("div");

    div.textContent =
        text;

    return div.innerHTML;
}


// ========================================
// CHAT PAGE START
// ========================================

if (
    window.location.pathname.endsWith(
        "chat.html"
    )
) {

    loadMessages();

    startRealtimeChat();
}

// ========================================
// LIVE NEWS
// ========================================

async function loadNews(category = "science") {

    const container =
        document.getElementById("news-container");

    if (!container) {
        return;
    }

    container.innerHTML = `
        <div class="news-loading">
            📰 Loading latest news...
        </div>
    `;


    try {

        const response =
            await fetch(
                `${SUPABASE_URL}/functions/v1/get-news?category=${category}`
            );


        const data =
            await response.json();


        if (!response.ok) {

            console.error(data);

            container.innerHTML = `
                <div class="news-error">
                    ❌ Could not load news.
                </div>
            `;

            return;
        }


        if (
            !data.articles ||
            data.articles.length === 0
        ) {

            container.innerHTML = `
                <div class="news-error">
                    😔 No news found.
                </div>
            `;

            return;
        }


        container.innerHTML = "";


        data.articles.forEach(function(article) {

            const card =
                document.createElement("article");

            card.className =
                "news-card";


            const image =
                article.image ||
                "https://images.unsplash.com/photo-1504711434969-e33886168f5c";


            const title =
                article.title ||
                "Untitled News";


            const description =
                article.description ||
                "Read the latest story.";


            const source =
                article.source?.name ||
                "News";


            const published =
                article.publishedAt
                    ? new Date(
                        article.publishedAt
                    ).toLocaleString()
                    : "";


            card.innerHTML = `

                <img
                    src="${image}"
                    alt="${escapeHtml(title)}"
                    onerror="this.src='https://images.unsplash.com/photo-1504711434969-e33886168f5c'"
                >

                <div class="news-content">

                    <span class="category">
                        📰 ${escapeHtml(source)}
                    </span>

                    <h3>
                        ${escapeHtml(title)}
                    </h3>

                    <p>
                        ${escapeHtml(description)}
                    </p>

                    <small class="news-time">
                        🕐 ${published}
                    </small>

                    <div class="news-actions">

                        <button
                            onclick="likePost(this)"
                        >
                            ❤️ Like
                        </button>

                        <button
                            onclick="window.open('${article.url}', '_blank')"
                        >
                            📖 Read More
                        </button>

                    </div>

                </div>
            `;


            container.appendChild(card);

        });


    } catch (error) {

        console.error(
            "News loading error:",
            error
        );


        container.innerHTML = `
            <div class="news-error">
                ❌ Something went wrong while loading news.
            </div>
        `;
    }
}

// Load news when Home page opens

if (
    document.getElementById("news-container")
) {

    loadNews("science");

}