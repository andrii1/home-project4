/* eslint-disable import/no-extraneous-dependencies */
import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import './Blog.Style.css';
import { apiURL } from '../../apiURL';
import { CardCategories } from '../../components/CardCategories/CardCategories.component';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSearch } from '@fortawesome/free-solid-svg-icons';
import { Button } from '../../components/Button/Button.component';
// eslint-disable-next-line import/no-extraneous-dependencies
import { getDateFromTimestamp } from '../../utils/getDateFromTimestamp';
import InfiniteScroll from 'react-infinite-scroll-component';
import { Loading } from '../../components/Loading/Loading.Component';

export const Blog = () => {
  const [searchTerms, setSearchTerms] = useState();
  const [resultsHome, setResultsHome] = useState([]);
  const [blogs, setBlogs] = useState([]);
  const [showAppsBy, setShowAppsBy] = useState('alphabet');
  const [orderBy, setOrderBy] = useState({
    column: 'id',
    direction: 'desc',
  });
  const [page, setPage] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // useEffect(() => {
  //   async function fetchBlogs() {
  //     const response = await fetch(`${apiURL()}/blogs/`);
  //     const data = await response.json();
  //     setBlogs(data);
  //   }
  //   fetchBlogs();
  // }, []);

  // first fetch
  useEffect(() => {
    setIsLoading(true);
    const url = `${apiURL()}/blogs?page=0&column=${orderBy.column}&direction=${
      orderBy.direction
    }`;

    async function fetchBlogs() {
      const response = await fetch(url);
      const json = await response.json();

      let hasMore = true;
      if (json.data.some((item) => item.id === json.lastItem.id)) {
        hasMore = false;
      }

      setBlogs({
        data: json.data,
        lastItem: json.lastItem,
        hasMore,
      });
      setPage((prevPage) => prevPage + 1);
      setIsLoading(false);
    }

    fetchBlogs();
  }, [orderBy.column, orderBy.direction]);

  const fetchBlogs = async () => {
    setIsLoading(true);

    const url = `${apiURL()}/blogs?page=${page}&column=${
      orderBy.column
    }&direction=${orderBy.direction}`;

    const response = await fetch(url);
    const json = await response.json();

    let hasMore = true;

    if (json.data.some((item) => item.id === json.lastItem.id)) {
      hasMore = false;
    }

    setBlogs((prevItems) => {
      return {
        data: [...prevItems.data, ...json.data],
        lastItem: json.lastItem,
        hasMore,
      };
    });

    setPage((prev) => prev + 1);
  };

  const cardItems = blogs?.data?.map((blog) => {
    return (
      <Link to={`../blog/${blog.slug}`} className="card-blog">
        <h2>{blog.title}</h2>
        {blog.summary && (
          <div className="blog-preview">{`${blog.summary}`}</div>
        )}
        <div className="date">{getDateFromTimestamp(blog.created_at)}</div>
      </Link>
    );
  });

  const blogSchema = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'Top App Deals Blog',
    description:
      'Discover the latest app deals, discounts, tips, and recommendations.',
    url: 'https://www.topappdeals.com/blog',
    publisher: {
      '@type': 'Organization',
      name: 'Top App Deals',
      url: 'https://www.topappdeals.com',
      logo: {
        '@type': 'ImageObject',
        url: 'https://www.topappdeals.com/logo512.png',
      },
    },
  };

  return (
    <>
      <Helmet>
        <title>Blog - Top App Deals</title>
        <meta name="description" content="Top App Deals blog" />
        <link rel="canonical" href="https://www.topappdeals.com/blog" />

        <meta name="robots" content="max-image-preview:large" />

        {/* Open Graph */}
        <meta property="og:type" content="website" />
        <meta property="og:title" content="Blog | Top App Deals" />
        <meta
          property="og:description"
          content="Discover the latest app deals, discounts, tips, and recommendations."
        />
        <meta property="og:url" content="https://www.topappdeals.com/blog" />
        <meta property="og:site_name" content="Top App Deals" />

        {/* Twitter Cards */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Blog | Top App Deals" />
        <meta
          name="twitter:description"
          content="Discover the latest app deals, discounts, tips, and recommendations."
        />

        {/* Structured Data */}
        <script type="application/ld+json">{JSON.stringify(blogSchema)}</script>
      </Helmet>
      {/* <div className="hero"></div> */}
      <div className="container-blog">
        <header>
          <h1>Blog</h1>
        </header>
        {/* <div className="container-apps-sort">
        <Link
          className={showAppsBy === 'alphabet' ? '' : 'apps-sort-underline'}
          onClick={() => setShowAppsBy('alphabet')}
        >
          By alphabet
        </Link>
        <Link
          className={showAppsBy === 'topics' ? '' : 'apps-sort-underline'}
          onClick={() => setShowAppsBy('topics')}
        >
          By topics
        </Link>
      </div> */}
        {blogs.data ? (
          <section className="container-scroll">
            <InfiniteScroll
              dataLength={blogs.data.length}
              next={fetchBlogs}
              hasMore={blogs.hasMore}
              loader={<p>Loading...</p>}
              endMessage={<p>No more blogs.</p>}
              className="container-cards container-cards-blog"
            >
              {blogs?.data?.map((blog) => {
                return (
                  <Link to={`../blog/${blog.slug}`} className="card-blog">
                    <h2>{blog.title}</h2>
                    {blog.summary && (
                      <div className="blog-preview">{`${blog.summary}`}</div>
                    )}
                    <div className="date">
                      {getDateFromTimestamp(blog.created_at)}
                    </div>
                  </Link>
                );
              })}
            </InfiniteScroll>
          </section>
        ) : (
          <Loading />
        )}
        {/* <section className="container-cards container-cards-blog">
          {cardItems}
        </section> */}
      </div>
    </>
  );
};
