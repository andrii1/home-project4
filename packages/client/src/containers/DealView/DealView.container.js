/* eslint-disable no-await-in-loop */
/* eslint-disable import/no-extraneous-dependencies */
/* eslint-disable no-nested-ternary */
import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { Button } from '../../components/Button/Button.component';
import { ContainerCta } from '../../components/ContainerCta/ContainerCta.component';
import { Badge } from '../../components/Badge/Badge.component';
import { Card } from '../../components/Card/Card.component';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Modal from '../../components/Modal/Modal.Component';
import iconCopy from '../../assets/images/icons8-copy-24.png';
import appStoreLogo from '../../assets/images/download-on-the-app-store-apple-logo.svg';
import googlePlayStoreLogo from '../../assets/images/google-play-badge-logo.svg';
import { Dropdown } from '../../components/Dropdown/Dropdown.Component';
import TextFormTextarea from '../../components/Input/TextFormTextarea.component';
import Toast from '../../components/Toast/Toast.Component';
import Markdown from 'markdown-to-jsx';
import { Loading } from '../../components/Loading/Loading.Component';
import ImageGallery from 'react-image-gallery';
import { useLikes } from '../../utils/hooks/useLikes';
import { ThumbsUp, ThumbsDown } from 'lucide-react';
import { Breadcrumb } from '../../components/Breadcrumb/Breadcrumb.component';

import {
  faEnvelope,
  faLink,
  faCaretUp,
  faArrowUpRightFromSquare,
  faHeart as faHeartSolid,
} from '@fortawesome/free-solid-svg-icons';
import {
  faFacebookF,
  faTwitter,
  faLinkedinIn,
} from '@fortawesome/free-brands-svg-icons';
import {
  FacebookShareButton,
  TwitterShareButton,
  LinkedinShareButton,
  EmailShareButton,
} from 'react-share';
import appImage from '../../assets/images/app-placeholder.svg';
import { faHeart, faCopy } from '@fortawesome/free-regular-svg-icons';

import { apiURL } from '../../apiURL';
import './DealView.styles.css';
import { useUserContext } from '../../userContext';
import { FormNewCode } from '../../components/FormNewCode/FormNewCode.component';
import { getMostUsedWords } from '../../utils/getMostUsedWords';

export const DealView = () => {
  const { slug } = useParams();
  const [openModal, setOpenModal] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [openToast, setOpenToast] = useState(false);
  const [animation, setAnimation] = useState('');
  const [favorites, setFavorites] = useState([]);
  const [topicsFromDeals, setTopicsFromDeals] = useState([]);
  const navigate = useNavigate();
  const [deal, setDeal] = useState({});
  const [dealCodes, setDealCodes] = useState([]);
  const [appAppStore, setAppAppStore] = useState({});
  const [similarApps, setSimilarApps] = useState([]);
  const [similarDealsFromApp, setSimilarDealsFromApp] = useState([]);
  const [comments, setComments] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const { user } = useUserContext();
  const [validForm, setValidForm] = useState(false);
  const [invalidForm, setInvalidForm] = useState(false);
  const [comment, setComment] = useState('');
  const [commentError, setCommentError] = useState(null);
  const [allRatings, setAllRatings] = useState([]);
  const [ratings, setRatings] = useState([]);
  const [searches, setSearches] = useState([]);
  const [keywords, setKeywords] = useState([]);
  const [openAddCodeForm, setOpenAddCodeForm] = useState(false);
  const [openConfirmationModal, setOpenConfirmationModal] = useState(false);
  const {
    likes: positiveLikes,
    allLikes: allPositiveLikes,
    addLike: addPositiveLike,
    deleteLike: deletePositiveLike,
  } = useLikes(user, 'positiveLikes');

  const {
    likes: negativeLikes,
    allLikes: allNegativeLikes,
    addLike: addNegativeLike,
    deleteLike: deleteNegativeLike,
  } = useLikes(user, 'negativeLikes');
  const [hasPreviousPage, setHasPreviousPage] = useState(false);

  useEffect(() => {
    async function fetchCodesForADeal(dealId) {
      const response = await fetch(`${apiURL()}/codes/?deal=${dealId}`);
      const appResponse = await response.json();
      setDealCodes(appResponse);
    }

    async function fetchSearchesForADeal(dealId) {
      const response = await fetch(`${apiURL()}/searches/?deal=${dealId}`);
      const appResponse = await response.json();
      setSearches(appResponse);
    }

    async function fetchKeywordsForADeal(dealId) {
      const response = await fetch(`${apiURL()}/keywordsDeals/?deal=${dealId}`);
      const appResponse = await response.json();
      setKeywords(appResponse);
    }

    const fetchData = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`${apiURL()}/deals/${slug}`);
        const json = await response.json();
        const dealData = json[0];

        if (!dealData) throw new Error('Deal not found');

        setDeal(dealData);

        await Promise.all([
          fetchCodesForADeal(dealData.id),
          fetchSearchesForADeal(dealData.id),
          fetchKeywordsForADeal(dealData.id),
        ]);
      } catch (e) {
        setError({ message: e.message || 'Failed to fetch data' });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [slug]);

  useEffect(() => {
    async function fetchAppAppStore(appleId) {
      setLoading(true);
      try {
        const response = await fetch(`${apiURL()}/appsAppStore/${appleId}`);
        const example = await response.json();
        setAppAppStore(example.results[0]);
      } catch (e) {
        setError({ message: e.message || 'Failed to fetch data' });
      }
      setLoading(false);
    }
    deal.appAppleId && fetchAppAppStore(deal.appAppleId);
  }, [deal.appAppleId]);

  useEffect(() => {
    async function fetchSimilarApps() {
      setLoading(true);
      try {
        const response = await fetch(`${apiURL()}/deals`);
        const appsResponse = await response.json();
        const similarAppsArray = appsResponse
          .filter((item) => item.topic_id === deal.topic_id)
          .filter((item) => item.app_id !== deal.app_id)
          .filter((item) => item.id !== deal.id);
        setSimilarApps(similarAppsArray);

        const similarDealsFromAppArray = appsResponse
          .filter((item) => item.app_id === deal.app_id)
          .filter((item) => item.id !== deal.id);
        setSimilarDealsFromApp(similarDealsFromAppArray);
      } catch (e) {
        setError({ message: e.message || 'Failed to fetch data' });
      }
      setLoading(false);
    }

    fetchSimilarApps();
  }, [deal.topic_id, deal.id, deal.app_id]);

  const fetchCommentsByAppId = useCallback(async (appId) => {
    const response = await fetch(`${apiURL()}/comments?appId=${appId}`);
    const commentResponse = await response.json();
    setComments(commentResponse);
  }, []);

  useEffect(() => {
    fetchCommentsByAppId(deal.id);
  }, [fetchCommentsByAppId, deal.id]);

  const navigateBack = () => {
    navigate(-1);
  };

  const addComment = async (commentContent) => {
    const response = await fetch(`${apiURL()}/comments`, {
      method: 'POST',
      headers: {
        token: `token ${user?.uid}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        content: commentContent,
        deal_id: deal.id,
      }),
    });
    if (response.ok) {
      fetchCommentsByAppId(deal.id);
    }
  };

  const commentHandler = (event) => {
    setComment(event.target.value);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!comment) {
      setCommentError('Comment is required!');
      setInvalidForm(true);
      setValidForm(false);
      return;
    }
    if (comment.trim().length < 5) {
      setCommentError('Comment must be more than five characters!');
      setInvalidForm(true);
      setValidForm(false);
      return;
    }

    setInvalidForm(false);
    setValidForm(true);
    addComment(comment);
    setOpenConfirmationModal(true);
    setComment('');
  };
  const getOnlyYearMonthDay = (dateString) => {
    const date = new Date(dateString);
    return date.toISOString().split('T')[0];
  };

  // useEffect(() => {
  //   async function fetchData() {
  //     setLoading(true);
  //     const results = [];
  //     const combinedText = `${app?.description} ${app?.description_long} ${app?.appDescription}`;
  //     const words = getMostUsedWords(combinedText, 10);

  //     for (const [word] of words) {
  //       try {
  //         const res = await fetch(
  //           `${apiURL()}/deals?page=0&column=id&direction=desc&search=${encodeURIComponent(
  //             word,
  //           )}`,
  //         );
  //         const data = await res.json();
  //         if (data.data.length > 1) {
  //           const wordWithLink = { title: word, url: `deals/search/${word}` };
  //           results.push(wordWithLink);
  //         }
  //       } catch (err) {
  //         return;
  //       }
  //     }

  //     setTopicsFromDeals(results);
  //     setLoading(false);
  //   }
  //   if (app?.description) {
  //     fetchData();
  //   }
  // }, [deal.description, deal.description_long, deal.appDescription]);

  const cardItems = similarApps.map((item) => {
    // const relatedTopics = topics
    //   .filter((topic) => topic.categoryId === category.id)
    //   .map((item) => item.id);
    return (
      <Card
        id={item.id}
        cardUrl={`/deals/${item.slug}`}
        title={item.title}
        description={item.description}
        url={item.url}
        urlImage={item.url_image === null ? 'deal' : item.url_image}
        // topic={item.topicTitle}
        appTitle={item.appTitle}
        smallCard
      />
    );
  });

  const cardItemsSimilarDealsFromApp = similarDealsFromApp.map((item) => {
    return (
      <Card
        id={item.id}
        cardUrl={`/deals/${item.slug}`}
        title={item.title}
        description={item.description}
        url={item.url}
        urlImage={item.url_image === null ? 'deal' : item.url_image}
        topic={item.topicTitle}
        smallCard
      />
    );
  });

  const searchItems = searches.map((search) => {
    return (
      <Link to={`../../deals/searchterm/${search.id}`} target="_blank">
        <Button
          size="medium"
          secondary
          icon={<FontAwesomeIcon icon={faArrowUpRightFromSquare} size="sm" />}
          label={search.title}
        />
      </Link>
    );
  });

  const fetchFavorites = useCallback(async () => {
    const url = `${apiURL()}/favorites`;
    const response = await fetch(url, {
      headers: {
        token: `token ${user?.uid}`,
      },
    });
    const favoritesData = await response.json();

    if (Array.isArray(favoritesData)) {
      setFavorites(favoritesData);
    } else {
      setFavorites([]);
    }
  }, [user]);

  useEffect(() => {
    fetchFavorites();
  }, [fetchFavorites]);

  const addFavorite = async (dealId) => {
    const response = await fetch(`${apiURL()}/favorites`, {
      method: 'POST',
      headers: {
        token: `token ${user?.uid}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        deal_id: dealId,
      }),
    });
    if (response.ok) {
      fetchFavorites();
    }
  };

  const handleDeleteBookmarks = (favoritesId) => {
    const deleteFavorites = async () => {
      const response = await fetch(`${apiURL()}/favorites/${favoritesId} `, {
        method: 'DELETE',
        headers: {
          token: `token ${user?.uid}`,
        },
      });

      if (response.ok) {
        fetchFavorites();
      }
    };

    deleteFavorites();
  };

  const toggleModal = () => {
    setOpenModal(false);
    document.body.style.overflow = 'visible';
  };

  const fetchAllRatings = useCallback(async () => {
    const url = `${apiURL()}/ratings`;
    const response = await fetch(url);
    const ratingsData = await response.json();
    setAllRatings(ratingsData);
  }, []);

  useEffect(() => {
    fetchAllRatings();
  }, [fetchAllRatings]);

  const fetchRatings = useCallback(async () => {
    const url = `${apiURL()}/ratings`;
    const response = await fetch(url, {
      headers: {
        token: `token ${user?.uid}`,
      },
    });
    const ratingsData = await response.json();

    if (Array.isArray(ratingsData)) {
      setRatings(ratingsData);
    } else {
      setRatings([]);
    }
  }, [user]);

  useEffect(() => {
    fetchRatings();
  }, [fetchRatings]);

  const addRating = async (appId) => {
    const response = await fetch(`${apiURL()}/ratings`, {
      method: 'POST',
      headers: {
        token: `token ${user?.uid}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        deal_id: appId,
      }),
    });
    if (response.ok) {
      fetchRatings();
      fetchAllRatings();
    }
  };

  const deleteRating = async (appId) => {
    const response = await fetch(`${apiURL()}/ratings/${appId}`, {
      method: 'DELETE',
      headers: {
        token: `token ${user?.uid}`,
        'Content-Type': 'application/json',
      },
    });
    if (response.ok) {
      fetchRatings();
      fetchAllRatings();
    }
  };

  const copyToClipboard = (item) => {
    navigator.clipboard.writeText(item);
    setOpenToast(true);
    setAnimation('open-animation');

    setTimeout(() => {
      setAnimation('close-animation');
    }, 2000);
    setTimeout(() => {
      setOpenToast(false);
    }, 2500);
  };

  const dealCodesInTitle = dealCodes.map((i) => {
    return `(${i.title})`;
  });

  const showNumberOfCodesInTitle = (codes) => {
    let title;
    if (codes.length === 1) {
      title = 'code';
    } else {
      title = 'codes';
    }

    return `${codes.length} ${title}`;
  };

  // const images = [
  //   {
  //     original: 'https://picsum.photos/id/1018/1000/600/',
  //     thumbnail: 'https://picsum.photos/id/1018/250/150/',
  //   },
  //   {
  //     original: 'https://picsum.photos/id/1015/300/600/',
  //     thumbnail: 'https://picsum.photos/id/1015/150/450/',
  //   },
  //   {
  //     original: 'https://picsum.photos/id/1019/1000/600/',
  //     thumbnail: 'https://picsum.photos/id/1019/250/150/',
  //   },
  // ];

  // if (loading) {
  //   return (
  //     <>
  //       <Helmet>
  //         <title>Loading...</title>
  //         <meta name="description" content="Fetching deal details" />
  //       </Helmet>
  //       <main className="loading-container">
  //         <Loading />
  //       </main>
  //     </>
  //   );
  // }

  // usage
  const priceValidUntil = getPriceValidUntil(30);

  // Breadcrumb schema
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://www.topappdeals.com',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Deals',
        item: 'https://www.topappdeals.com/deals',
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: deal.title,
        item: `https://www.topappdeals.com/deals/${deal.slug}`,
      },
    ],
  };

  const handleGoBack = () => {
    navigate(-1);
  };

  useEffect(() => {
    // React Router v6+ keeps track of navigation index
    setHasPreviousPage(window.history.state && window.history.state.idx > 0);
  }, []);

  if (error) {
    return (
      <>
        <Helmet>
          <title>Error</title>
          <meta name="description" content="Something went wrong" />
        </Helmet>
        <main className="error-container">
          <h2>{error.message || 'Something went wrong'}</h2>
        </main>
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>
          {`${String(deal?.title).substring(0, 50)}${
            dealCodes.length > 0
              ? ` - ${dealCodesInTitle
                  .slice(0, 3)
                  .join(', ')} - ${showNumberOfCodesInTitle(dealCodes)}`
              : ''
          }` || 'Top App Deals'}
        </title>
        <meta
          name="description"
          content={
            keywords.length > 0
              ? keywords.map((keyword) => keyword.title).join(', ')
              : `${deal?.appTitle} referral code free, ${deal?.appTitle} refer a friend, ${deal?.appTitle} app discount, ${deal?.appTitle} rewards, ${deal?.appTitle} coupon code.`
          }
        />
        {/* Canonical URL */}
        <link
          rel="canonical"
          href={`https://www.topappdeals.com/deals/${deal.slug}`}
        />
        {/* Robots meta for large image preview (Google Discover) */}
        <meta name="robots" content="max-image-preview:large" />

        {/* Open Graph */}
        <meta property="og:type" content="product" />
        <meta property="og:title" content={deal.title} />
        <meta
          property="og:description"
          content={
            deal.meta_description ||
            deal.description?.slice(0, 155).replace(/\s+\S*$/, '')
          }
        />
        <meta property="og:image" content={deal.url_image} />
        <meta
          property="og:url"
          content={`https://www.topappdeals.com/deal/${deal.slug}`}
        />
        <meta property="og:site_name" content="Top App Deals" />

        {/* Twitter Cards */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={deal.title} />
        <meta
          name="twitter:description"
          content={
            deal.meta_description ||
            deal.description?.slice(0, 155).replace(/\s+\S*$/, '')
          }
        />
        <meta name="twitter:image" content={deal.url_image} />

        {/* Rich content */}

        <script type="application/ld+json">
          {JSON.stringify(breadcrumbSchema)}
        </script>
      </Helmet>

      <main>
        <section className="container-appview">
          <div className="header">
            {hasPreviousPage && (
              <Button secondary onClick={handleGoBack}>
                ← Go back
              </Button>
            )}

            <h1 className="hero-header">
              {`${deal?.title}
                ${
                  dealCodes.length > 0
                    ? ` - ${dealCodesInTitle
                        .slice(0, 3)
                        .join(', ')} - ${showNumberOfCodesInTitle(dealCodes)}`
                    : ''
                }`}
            </h1>
            <h3>{deal?.appTitle} deal</h3>
            <Breadcrumb
              items={[{ label: 'Home', to: '../' }, { label: deal?.title }]}
            />
          </div>
          <img
            className={
              appAppStore?.artworkUrl512 ? 'appview-icon' : 'appview-image'
            }
            alt={`${deal.title}`}
            src={
              appAppStore?.artworkUrl512 ||
              `http://res.cloudinary.com/dgarvanzw/image/upload/q_auto,f_auto/deals/${
                deal.url_image === '' || deal.url_image === null
                  ? 'deal'
                  : deal.url_image
              }.${
                deal.url_image === '' || deal.url_image === null ? 'svg' : 'png'
              }`
            }
          />
          {/* <ImageGallery items={images} /> */}
          <div className="container-deal-actions">
            <div className="container-rating">
              Rating
              {user &&
              allRatings.some((rating) => rating.deal_id === deal.id) &&
              ratings.some((rating) => rating.id === deal.id) ? (
                <button
                  type="button"
                  className="button-rating"
                  onClick={(event) => deleteRating(deal.id)}
                >
                  <FontAwesomeIcon icon={faCaretUp} />
                  {
                    allRatings.filter((rating) => rating.deal_id === deal.id)
                      .length
                  }
                </button>
              ) : user ? (
                <button
                  type="button"
                  className="button-rating"
                  onClick={(event) => addRating(deal.id)}
                >
                  <FontAwesomeIcon icon={faCaretUp} />
                  {
                    allRatings.filter((rating) => rating.deal_id === deal.id)
                      .length
                  }
                </button>
              ) : (
                <button
                  type="button"
                  className="button-rating"
                  onClick={() => {
                    setOpenModal(true);
                    setModalTitle('Sign up to vote');
                  }}
                >
                  <FontAwesomeIcon icon={faCaretUp} />
                  {
                    allRatings.filter((rating) => rating.deal_id === deal.id)
                      .length
                  }
                </button>
              )}
            </div>
            <div className="container-appview-buttons">
              {deal.appUrl && (
                <Link to={deal.appUrl} target="_blank">
                  <Button
                    size="large"
                    secondary
                    icon={
                      <FontAwesomeIcon
                        icon={faArrowUpRightFromSquare}
                        size="sm"
                      />
                    }
                    label={`Visit ${deal.appTitle} website`}
                  />
                </Link>
              )}
            </div>
            <div>
              {user && favorites.some((x) => x.id === deal.id) ? (
                <button
                  type="button"
                  onClick={() => handleDeleteBookmarks(deal.id)}
                  onKeyDown={() => handleDeleteBookmarks(deal.id)}
                  className="button-bookmark"
                >
                  Remove deal from saved &nbsp;
                  <FontAwesomeIcon icon={faHeartSolid} size="lg" />
                </button>
              ) : user ? (
                <button
                  type="button"
                  onClick={() => addFavorite(deal.id)}
                  onKeyDown={() => addFavorite(deal.id)}
                  className="button-bookmark"
                >
                  Save this deal &nbsp;
                  <FontAwesomeIcon icon={faHeart} size="lg" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setOpenModal(true);
                    setModalTitle('Sign up to add bookmarks');
                  }}
                  onKeyDown={() => addFavorite(deal.id)}
                  className="button-bookmark"
                >
                  Save <FontAwesomeIcon icon={faHeart} size="lg" />
                </button>
              )}
            </div>
          </div>
          <div className="container-codes">
            {dealCodes.length > 0 ? (
              <>
                <div className="container-title">
                  <h2>
                    {deal.title} -{' '}
                    {dealCodes.length > 0
                      ? `${showNumberOfCodesInTitle(dealCodes)}`
                      : ''}
                  </h2>
                </div>

                <div className="container-appview-codes-users">
                  {dealCodes.map((code) => {
                    const positiveLikesCount = allPositiveLikes.filter(
                      (like) => like.code_id === code.id,
                    ).length;

                    const negativeLikesCount = allNegativeLikes.filter(
                      (like) => like.code_id === code.id,
                    ).length;

                    return (
                      <div className="container-codes-users">
                        <div className="container-appview-codes">
                          <Button
                            size="medium"
                            primary
                            icon={<FontAwesomeIcon icon={faCopy} />}
                            label={code.title}
                            onClick={() => copyToClipboard(code.title)}
                          />
                          <Toast
                            open={openToast}
                            overlayClass={`toast ${animation}`}
                          >
                            <span>Copied to clipboard!</span>
                          </Toast>
                          {code.url && (
                            <Link to={code.url} target="_blank">
                              <Button
                                size="medium"
                                secondary
                                icon={
                                  <FontAwesomeIcon
                                    icon={faArrowUpRightFromSquare}
                                    size="sm"
                                  />
                                }
                                label="Link"
                              />
                            </Link>
                          )}
                          <Link to={`../../codes/${code.id}`}>
                            <Button
                              size="medium"
                              secondary
                              icon={
                                <FontAwesomeIcon
                                  icon={faArrowUpRightFromSquare}
                                  size="sm"
                                />
                              }
                              label="View"
                            />
                          </Link>
                          <div className="code-rating-group">
                            <div className="container-rating">
                              {user &&
                              positiveLikes.some(
                                (like) => like.id === code.id,
                              ) ? (
                                <div className="thumbs-container up">
                                  <ThumbsUp
                                    className="thumbs"
                                    color="green"
                                    size={20}
                                    onClick={() => deletePositiveLike(code.id)}
                                  />
                                  {positiveLikesCount}
                                </div>
                              ) : user ? (
                                <div className="thumbs-container up">
                                  <ThumbsUp
                                    color="green"
                                    className="thumbs"
                                    size={20}
                                    onClick={() => addPositiveLike(code.id)}
                                  />
                                  {positiveLikesCount}
                                </div>
                              ) : (
                                <div className="thumbs-container up">
                                  <ThumbsUp
                                    className="thumbs"
                                    size={20}
                                    color="green"
                                    onClick={() => {
                                      setOpenModal(true);
                                      setModalTitle('Sign up to vote');
                                    }}
                                  />
                                  {positiveLikesCount}
                                </div>
                              )}
                            </div>
                            <div className="container-rating">
                              {user &&
                              negativeLikes.some(
                                (like) => like.id === code.id,
                              ) ? (
                                <div className="thumbs-container down">
                                  <ThumbsDown
                                    className="thumbs"
                                    color="red"
                                    size={20}
                                    onClick={() => deleteNegativeLike(code.id)}
                                  />
                                  {negativeLikesCount}
                                </div>
                              ) : user ? (
                                <div className="thumbs-container down">
                                  <ThumbsDown
                                    color="red"
                                    className="thumbs"
                                    size={20}
                                    onClick={() => addNegativeLike(code.id)}
                                  />
                                  {negativeLikesCount}
                                </div>
                              ) : (
                                <div className="thumbs-container down">
                                  <ThumbsDown
                                    className="thumbs"
                                    size={20}
                                    color="red"
                                    onClick={() => {
                                      setOpenModal(true);
                                      setModalTitle('Sign up to vote');
                                    }}
                                  />
                                  {negativeLikesCount}
                                </div>
                              )}
                            </div>
                          </div>
                          <span className="codes-added-by">
                            added by {code.userFullName}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="container-title">
                <span>
                  <i>No codes yet</i> 😢 <i>Add your code now!</i>
                </span>
              </div>
            )}
          </div>
          {!user && (
            <div className="container-details cta">
              <div>
                <h2>🔥 Add your {deal.appTitle || ''} referral code</h2>
                <p>Create an account to get started for free</p>
              </div>
              <div>
                <Link target="_blank" to="/signup">
                  <Button primary label="Create my account 👌" />
                </Link>
              </div>
            </div>
          )}
          {user && (
            <div
              className={`container-details cta cta-gap ${
                openAddCodeForm ? 'cta-code-form' : ''
              }`}
            >
              {openAddCodeForm && (
                <Button
                  secondary
                  type="button"
                  onClick={() => setOpenAddCodeForm(false)}
                  className="button-container-add-code"
                >
                  X
                </Button>
              )}
              <div className="container-header-referral-code">
                <h2 className="h-no-margin h-no-margin-bottom">
                  🔥 Add your {deal.appTitle || ''} referral code
                </h2>
              </div>

              {!openAddCodeForm && (
                <div>
                  <Button
                    primary
                    onClick={() => setOpenAddCodeForm(true)}
                    label="Add a code 👌"
                  />
                </div>
              )}

              {openAddCodeForm && (
                <>
                  <FormNewCode
                    selectedOptionValue1={[deal.appTitle]}
                    selectedOptionValue2={[deal.title]}
                    className="form-code-appview"
                  />
                  <Link target="_blank" className="link" to="/codes/new">
                    Add a code to another app
                  </Link>
                </>
              )}
            </div>
          )}
          <div className="container-comments">
            <h2 className="h-no-margin h-no-margin-bottom">Comments</h2>
            {comments.length === 0 && (
              <div>
                <i>No comments yet. </i>
                {user && <i>Add a first one below.</i>}
              </div>
            )}
            {comments.length > 0 &&
              comments.map((item) => (
                <div className="form-container">
                  <div className="comment-box submit-box-new-comment">
                    <div>{item.content}</div>
                    <div className="comment-author-date">{`by ${
                      item.full_name
                    } on ${getOnlyYearMonthDay(item.created_at)}`}</div>
                  </div>
                </div>
              ))}
            {!user && (
              <div>
                <i>
                  <br />
                  <Link to="/signup" className="simple-link">
                    Sign up
                  </Link>{' '}
                  or{' '}
                  <Link to="/login" className="simple-link">
                    log in
                  </Link>{' '}
                  to add comments
                </i>
              </div>
            )}
            {user && (
              <div className="form-container">
                <div className="comment-box submit-box">
                  <form onSubmit={handleSubmit}>
                    <textarea
                      className="form-input textarea-new-comment"
                      value={comment}
                      placeholder="Your comment..."
                      onChange={commentHandler}
                    />

                    <Button
                      primary
                      className="btn-add-prompt"
                      type="submit"
                      label="Add comment"
                    />
                    {validForm && (
                      <Modal
                        title="Your comment has been submitted!"
                        open={openConfirmationModal}
                        toggle={() => setOpenConfirmationModal(false)}
                      />
                    )}
                    {invalidForm && (
                      <p className="error-message">{commentError}</p>
                    )}
                  </form>
                </div>
              </div>
            )}
          </div>
          {(!deal.description?.startsWith('Unlock') ||
            deal.description_short ||
            deal.description_long) && (
            <div className="container-description">
              <div className="container-title">
                <h2>{deal.title}</h2>
              </div>
              {!deal.description?.startsWith('Unlock') && (
                <p className="app-description main-description">
                  <Markdown>{deal.description}</Markdown>
                </p>
              )}
              {deal.description_short && (
                <>
                  <h3>Benefits</h3>
                  <p className="app-description">
                    <Markdown>{deal.description_short}</Markdown>
                  </p>
                </>
              )}
              {deal.description_long && (
                <>
                  <h3>Deal details</h3>
                  <p className="app-description">
                    {' '}
                    <Markdown>{deal.description_long}</Markdown>
                  </p>
                </>
              )}
            </div>
          )}
          {/*
          {deal.description_how_to_redeem && (
            <div className="container-description">
              <div className="container-title">
                <h2>How to redeem?</h2>
              </div>
              <p className="app-description main-description">
                <Markdown>{deal.description_how_to_redeem}</Markdown>
              </p>
            </div>
          )}
          */}
          <div className="container-details container-badges">
            {topicsFromDeals.length > 0 && (
              <div className="container-tags">
                <div className="badges">
                  <p className="p-no-margin">Related topics: </p>
                  <div className="badges-keywords">
                    {topicsFromDeals.map((topic, index) => (
                      <Link to={`../../${topic.url}`}>
                        <Button secondary label={topic.title} size="small" />
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            )}
            <div className="container-tags">
              <div className="badges">
                <p>App: </p>
                <div>
                  <Link to={`/apps/${deal.app_id}`} target="_blank">
                    <Button
                      secondary
                      label={deal.appTitle}
                      size="small"
                      icon={
                        <FontAwesomeIcon
                          icon={faArrowUpRightFromSquare}
                          size="sm"
                        />
                      }
                    />
                  </Link>
                </div>
              </div>
            </div>
            <div className="container-tags">
              <div className="badges">
                <p>Topic: </p>
                <div>
                  <Link to={`/deals/topic/${deal.topic_id}`} target="_blank">
                    <Button
                      secondary
                      label={deal.topicTitle}
                      size="small"
                      icon={
                        <FontAwesomeIcon
                          icon={faArrowUpRightFromSquare}
                          size="sm"
                        />
                      }
                    />
                  </Link>
                </div>
              </div>
              <div className="badges">
                <p>Category: </p>
                <div>
                  <Link
                    to={`/deals/category/${deal.category_id}`}
                    target="_blank"
                  >
                    <Button
                      secondary
                      label={deal.categoryTitle}
                      size="small"
                      icon={
                        <FontAwesomeIcon
                          icon={faArrowUpRightFromSquare}
                          size="sm"
                        />
                      }
                    />
                  </Link>
                </div>
              </div>
            </div>

            {keywords.length > 0 && (
              <div className="container-tags">
                <div className="badges">
                  <p className="p-no-margin">Tags: </p>
                  <div className="badges-keywords">
                    {keywords.map((keyword) => (
                      <Badge primary label={keyword.title} size="small" />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
          {deal.appAppleId || deal.appUrlGooglePlayStore ? (
            <div className="container-appview-box">
              <h2>Download {deal.appTitle} app</h2>
              <div className="container-store-logos">
                {deal.appAppleId && (
                  <Link
                    target="_blank"
                    to={`https://apps.apple.com/app/id${deal.appAppleId}`}
                    className="simple-link"
                  >
                    <img
                      src={appStoreLogo}
                      alt="App Store logo"
                      className="logo-store"
                    />
                  </Link>
                )}
                {deal.appUrlGooglePlayStore && (
                  <Link
                    target="_blank"
                    to={deal.appUrlGooglePlayStore}
                    className="simple-link"
                  >
                    <img
                      src={googlePlayStoreLogo}
                      alt="Google Play store logo"
                      className="logo-store"
                    />
                  </Link>
                )}
              </div>
            </div>
          ) : (
            ''
          )}
          {/* {deal.appAppleId && appAppStore && (
            <div className="container-appview-box">
              <h2>{app?.appTitle} app</h2>
              <p className="app-description">{appAppStore?.description}</p>
            </div>
          )} */}
          {deal.appDescription && (
            <div className="container-appview-box">
              <h2>{deal?.appTitle} app</h2>
              <p className="app-description">
                <Markdown>{deal?.appDescription}</Markdown>
              </p>
            </div>
          )}
          {deal.contact && (
            <div className="container-appview-box">
              <h2>{deal.title} support</h2>
              <div>
                <Link to={`mailto:${deal.contact}`} target="_blank">
                  <Button
                    secondary
                    icon={<FontAwesomeIcon icon={faEnvelope} size="sm" />}
                    label={`Contact ${deal.appTitle} support`}
                  />
                </Link>
              </div>
            </div>
          )}
          {/* <div className="container-related-searches">
            <h3>Related searches</h3>
            <div className="topics-div searches">
              {searches.map((search) => (
                <Link to={`/apps/search/${search.id}`} target="_blank">
                  <Button secondary label={search.title} />
                </Link>
              ))}
            </div>
          </div> */}
          <div className="icons-apps-page">
            <span>Share it: </span>
            <FontAwesomeIcon
              icon={faLink}
              className="button-copy"
              onClick={() =>
                copyToClipboard(`https://www.topappdeals.com/deals/${deal.id}`)
              }
            />
            <FacebookShareButton url={`/Apps/${deal.id}`}>
              <FontAwesomeIcon className="share-icon" icon={faFacebookF} />
            </FacebookShareButton>
            <TwitterShareButton
              url={`https://www.topappdeals.com/deals/${deal.id}`}
              title={`Check out this GPT App: '${deal.title}'`}
              hashtags={['Apps']}
            >
              <FontAwesomeIcon className="share-icon" icon={faTwitter} />
            </TwitterShareButton>
            <LinkedinShareButton
              url={`https://www.topappdeals.com/deals/${deal.id}`}
            >
              <FontAwesomeIcon className="share-icon" icon={faLinkedinIn} />
            </LinkedinShareButton>
            <EmailShareButton
              subject="Check out this deal!"
              body={`This app deal is great: '${deal.title}'`}
              url={`https://www.topappdeals.com/deals/${deal.id}`}
            >
              <FontAwesomeIcon icon={faEnvelope} />
            </EmailShareButton>
          </div>
          <ContainerCta user={user} />
          {similarDealsFromApp.length > 0 && (
            <div className="container-alternatives">
              <h2>🔎 Other deals from {deal.appTitle} app</h2>
              <div className="container-cards small-cards">
                {cardItemsSimilarDealsFromApp}
              </div>
            </div>
          )}
          {similarApps.length > 0 && (
            <div className="container-alternatives">
              <h2>🔎 Similar deals in {deal.topicTitle}</h2>
              <div className="container-cards small-cards">{cardItems}</div>
            </div>
          )}
          {searches.length > 0 && (
            <div className="container-alternatives">
              <h2>🔎 Related searches</h2>
              <div className="container-related-searches">{searchItems}</div>
            </div>
          )}
        </section>
        <Modal title={modalTitle} open={openModal} toggle={toggleModal}>
          <Link to="/signup">
            <Button primary label="Create an account" />
          </Link>
          or
          <Link to="/login">
            <Button secondary label="Log in" />
          </Link>
        </Modal>
      </main>
    </>
  );
};
