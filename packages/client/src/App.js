import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import './App.css';
import { Categories } from './containers/Categories/Categories.Container';
import { AllApps } from './containers/AllApps/AllApps.Container';
// import { Deals } from './containers/Deals/Deals.Container';
import { LandingPage } from './containers/LandingPage/LandingPage.Container';
import TestPage from './containers/TestPage/TestPage.Container';
import { Prompts } from './containers/Prompts/Prompts.Container';
import { DealView } from './containers/DealView/DealView.container';
import { AppView } from './containers/AppView/AppView.container';
import { CodeView } from './containers/CodeView/CodeView.container';
import { Signup } from './containers/Signup/Signup.Container';
import Login from './containers/Login/Login.Container';
import Reset from './containers/Reset/Reset.Container';
import { Dashboard } from './containers/Dashboard/Dashboard.Container';
import { Bookmarks } from './containers/Bookmarks/Bookmarks.Container';
import { Faq } from './containers/Faq/Faq.Container';
import { Submit } from './containers/Submit/Submit.Container';
import { StripeSuccess } from './containers/StripeSuccess/StripeSuccess.Container';
import { StripeCancel } from './containers/StripeCancel/StripeCancel.Container';
import { PageNotFound } from './containers/PageNotFound/PageNotFound.Container';
import { Navigation } from './components/Navigation/Navigation.component';
import { Footer } from './components/Footer/Footer.component';
import { UserProvider } from './userContext';
import { Community } from './containers/Community/Community.Container';
import { SubmitThread } from './containers/SubmitThread/SubmitThread.Container';
import { ThreadView } from './containers/ThreadView/ThreadView.container';
import { Blog } from './containers/Blog/Blog.Container';
import { BlogView } from './containers/BlogView/BlogView.Container';
import { Deals } from './containers/Deals/Deals.Container';

function App() {
  return (
    <div className="app">
      <Router>
        <UserProvider>
          <Navigation />
          <Routes>
            <Route path="/" element={<Deals />} />
            <Route path="/codes" element={<Deals />} />
            <Route path="/landing" element={<LandingPage />} />
            <Route path="/test" element={<Prompts />} />
            <Route path="/all-apps" element={<AllApps />} />
            <Route exact path="/deals/:slug" element={<DealView />} />
            <Route path="/deals/*" element={<Deals />} />
            <Route path="/categories" element={<Categories />} />
            {/* <Route path="/tags" element={<Tags />} /> */}
            <Route exact path="/apps/:id" element={<AppView />} />
            <Route
              exact
              path="/deals/topic/:topicIdParam"
              element={<Deals />}
            />
            <Route
              exact
              path="/deals/category/:categoryIdParam"
              element={<Deals />}
            />
            <Route
              exact
              path="/deals/searchterm/:searchTermIdParam"
              element={<Deals />}
            />
            <Route
              exact
              path="/deals/search/:searchParam"
              element={<Deals />}
            />
            <Route exact path="/deals/app/:appIdParam" element={<Deals />} />
            <Route exact path="/codes/:id" element={<CodeView />} />
            <Route exact path="/faq" element={<Faq />} />
            <Route exact path="/codes/new" element={<Submit />} />
            <Route exact path="/success" element={<StripeSuccess />} />
            <Route exact path="/cancel" element={<StripeCancel />} />
            <Route exact path="/bookmarks" element={<Bookmarks />} />
            <Route path="/community" element={<Community />} />
            <Route path="/community/threads/new" element={<SubmitThread />} />
            <Route
              exact
              path="community/threads/:id"
              element={<ThreadView />}
            />
            <Route exact path="/login" element={<Login />} />
            <Route exact path="/signup" element={<Signup />} />
            <Route exact path="/reset" element={<Reset />} />
            <Route exact path="/dashboard" element={<Dashboard />} />
            <Route path="/blog" element={<Blog />} />
            <Route exact path="/blog/:slugParam" element={<BlogView />} />
            <Route path="*" element={<PageNotFound />} />
          </Routes>
          <Footer />
        </UserProvider>
      </Router>
    </div>
  );
}

export default App;
