import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  Link,
  useParams,
  useNavigate,
  useLocation,
  useSearchParams,
} from 'react-router-dom';
import { Helmet } from 'react-helmet';
import './Deals.Style.css';
import { apiURL } from '../../apiURL';
import { Card } from '../../components/Card/Card.component';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Button } from '../../components/Button/Button.component';
import { Loading } from '../../components/Loading/Loading.Component';
import DropDownView from '../../components/CategoriesListDropDown/CategoriesListDropDown.component';
// eslint-disable-next-line import/no-extraneous-dependencies
import InfiniteScroll from 'react-infinite-scroll-component';
import Modal from '../../components/Modal/Modal.Component';
import { useUserContext } from '../../userContext';
import { capitalize } from '../../utils/capitalize';
import { getPageMeta } from '../../utils/getPageMeta';
import {
  PRICING_OPTIONS,
  PLATFORMS_OPTIONS,
  SOCIALS_OPTIONS,
  OTHER_OPTIONS,
} from '../../lib/constants/filters';

import {
  faSearch,
  faFilter,
  faList,
  faGrip,
  faBookmark as faBookmarkSolid,
  faBookOpen,
} from '@fortawesome/free-solid-svg-icons';
import { ListFilter, X } from 'lucide-react';
import MultiSelectDropdown from '../../components/MultiSelectDropdown/MultiSelectDropdown.component';

const tabs = ['Categories', 'Tags'];
const sortOptions = [
  'Recent',
  'Trending',
  'Highest rated',
  'Most bookmarked',
  'A-Z',
  'Z-A',
];
const defaultImageUrl =
  'http://res.cloudinary.com/dgarvanzw/image/upload/q_auto,f_auto/deals/deal.svg';

export const Deals = () => {
  const { user } = useUserContext();
  const location = useLocation();
  // const { searchParam } = useParams();
  const [searchTerms, setSearchTerms] = useState();
  const [sortOrder, setSortOrder] = useState('Recent');

  const [openModal, setOpenModal] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [categories, setCategories] = useState([]);
  const [apps, setApps] = useState([]);
  const [tags, setTags] = useState([]);
  const [keywords, setKeywords] = useState([]);
  const [highlights, setHighlights] = useState([]);
  const [platforms, setPlatforms] = useState([]);
  const [userTypes, setUserTypes] = useState([]);
  const [occasions, setOccasions] = useState([]);
  const [useCases, setUseCases] = useState([]);
  const [countries, setCountries] = useState([]);
  const [areas, setAreas] = useState([]);
  const [cities, setCities] = useState([]);
  const [filteredCategories, setFilteredCategories] = useState([]);
  const [filteredApps, setFilteredApps] = useState([]);
  const [filteredTags, setFilteredTags] = useState([]);
  const [filteredKeywords, setFilteredKeywords] = useState([]);
  const [filteredHighlights, setFilteredHighlights] = useState([]);
  const [filteredUseCases, setFilteredUseCases] = useState([]);

  const [filteredPricing, setFilteredPricing] = useState([]);
  const [filteredPlatforms, setFilteredPlatforms] = useState([]);
  const [filteredSocials, setFilteredSocials] = useState([]);
  const [filteredOther, setFilteredOther] = useState([]);
  const [filteredSearch, setFilteredSearch] = useState([]);
  const [showFiltersContainer, setShowFiltersContainer] = useState(false);
  const [showCategoriesContainer, setShowCategoriesContainer] = useState(false);
  const [favorites, setFavorites] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [listView, setListView] = useState(false);
  const [page, setPage] = useState(0);
  const [counter, setCounter] = useState(0);
  const [deals, setDeals] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [orderBy, setOrderBy] = useState({
    column: 'id',
    direction: 'desc',
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState('Categories');
  const [showTagsContainer, setShowTagsContainer] = useState(false);
  const [showSearchContainer, setShowSearchContainer] = useState(false);
  const [searchTrending, setSearchTrending] = useState([]);
  const navigate = useNavigate();
  const [filtersReady, setFiltersReady] = useState(false);

  const toggleModal = () => {
    setOpenModal(false);
    document.body.style.overflow = 'visible';
  };

  const parseFiltersFromPath = useCallback(() => {
    // Remove "/deals/" from the start
    const path = location.pathname.replace(/^\/deals\/?/, '');
    const parts = path.split('/');

    const filters = {};
    for (let i = 0; i < parts.length; i += 2) {
      const key = parts[i];
      const value = parts[i + 1];
      if (key && value) {
        filters[key] = value.split(',');
      }
    }
    return filters;
  }, [location.pathname]);

  // set filters from url
  useEffect(() => {
    const filters = parseFiltersFromPath();

    setFilteredCategories(filters.categories || []);
    setFilteredApps(filters.apps || []);
    setFilteredTags(filters.tags || []);
    setFilteredKeywords(filters.keywords || []);
    setFilteredHighlights(filters.highlights || []);
    setFilteredUseCases(filters.useCases || []);
    setFilteredPricing(filters.pricing || []);
    setFilteredPlatforms(filters.platforms || []);
    setFilteredSocials(filters.socials || []);
    setFilteredOther(filters.other || []);
    setFilteredSearch(filters.search || []);
    setFiltersReady(true); // <---- ADD THIS
  }, [location.pathname, parseFiltersFromPath]);

  // first fetch
  useEffect(() => {
    if (!filtersReady) return; // ⛔ Wait until filters loaded
    setPage(0);
    setIsLoading(true);
    const params = new URLSearchParams({
      page: 0,
      column: orderBy.column,
      direction: orderBy.direction,
    });

    // Categories
    if (filteredCategories.length > 0) {
      params.append('categories', filteredCategories.join(','));
    }

    // Apps
    if (filteredApps.length > 0) {
      params.append('apps', filteredApps.join(','));
    }

    // Tags
    if (filteredTags.length > 0) {
      params.append('tags', filteredTags.join(','));
    }

    // Keywords
    if (filteredKeywords.length > 0) {
      params.append('keywords', filteredKeywords.join(','));
    }

    // Highlights
    if (filteredHighlights.length > 0) {
      params.append('highlights', filteredHighlights.join(','));
    }

    // useCases
    if (filteredUseCases.length > 0) {
      params.append('useCases', filteredUseCases.join(','));
    }

    // Pricing
    if (filteredPricing.length > 0) {
      params.append('pricing', filteredPricing.join(','));
    }

    // Platforms
    if (filteredPlatforms.length > 0) {
      params.append('platforms', filteredPlatforms.join(','));
    }

    // Socials
    if (filteredSocials.length > 0) {
      params.append('socials', filteredSocials.join(','));
    }

    // Other
    if (filteredOther.length > 0) {
      params.append('other', filteredOther.join(','));
    }

    // Search
    if (filteredSearch.length > 0) {
      params.append('search', filteredSearch.join(','));
    }

    const url = `${apiURL()}/deals?${params.toString()}`;

    async function fetchData() {
      const response = await fetch(url);
      const json = await response.json();

      let hasMore = true;
      if (json.data?.some((item) => item.id === json.lastItem.id)) {
        hasMore = false;
      }

      setDeals({
        data: json.data,
        lastItem: json.lastItem,
        hasMore,
      });
      // setPage((prevPage) => prevPage + 1);
      setPage(1);
      setIsLoading(false);
    }

    fetchData();
  }, [
    filteredCategories,
    filteredApps,
    orderBy.column,
    orderBy.direction,
    filteredPricing,
    filteredTags,
    filteredKeywords,
    filteredPlatforms,
    filteredSocials,
    filteredOther,
    filteredHighlights,
    filteredUseCases,
    searchParams,
    filteredSearch,
    filtersReady,
  ]);

  const fetchDeals = async () => {
    if (!filtersReady) return; // ⛔ Wait until filters loaded
    setIsLoading(true);
    setError(null);

    const params = new URLSearchParams({
      page,
      column: orderBy.column,
      direction: orderBy.direction,
    });

    // Categories
    if (filteredCategories.length > 0) {
      params.append('categories', filteredCategories.join(','));
    }

    // Apps
    if (filteredApps.length > 0) {
      params.append('apps', filteredApps.join(','));
    }

    // Tags
    if (filteredTags.length > 0) {
      params.append('tags', filteredTags.join(','));
    }

    // Keywords
    if (filteredKeywords.length > 0) {
      params.append('keywords', filteredKeywords.join(','));
    }

    // Highlights
    if (filteredHighlights.length > 0) {
      params.append('highlights', filteredHighlights.join(','));
    }

    // useCases
    if (filteredUseCases.length > 0) {
      params.append('useCases', filteredUseCases.join(','));
    }

    // Pricing
    if (filteredPricing.length > 0) {
      params.append('pricing', filteredPricing.join(','));
    }

    // Platforms
    if (filteredPlatforms.length > 0) {
      params.append('platforms', filteredPlatforms.join(','));
    }

    // Socials
    if (filteredSocials.length > 0) {
      params.append('socials', filteredSocials.join(','));
    }

    // Other
    if (filteredOther.length > 0) {
      params.append('other', filteredOther.join(','));
    }

    // Search
    if (filteredSearch.length > 0) {
      params.append('search', filteredSearch.join(','));
    }

    const url = `${apiURL()}/deals?${params.toString()}`;

    const response = await fetch(url);
    const json = await response.json();

    // setDeals({ data: json.data, totalCount: json.totalCount, hasMore });

    let hasMore = true;

    if (json.data?.some((item) => item.id === json.lastItem.id)) {
      hasMore = false;
    }

    setDeals((prevItems) => {
      return {
        data: [...prevItems.data, ...json.data],
        lastItem: json.lastItem,
        hasMore,
      };
    });

    setPage((prev) => prev + 1);
  };

  useEffect(() => {
    async function fetchCategories() {
      const response = await fetch(`${apiURL()}/categories/`);
      const data = await response.json();
      const sorted = data.sort((a, b) => a.title.localeCompare(b.title));
      setCategories(sorted);
    }

    async function fetchApps() {
      const response = await fetch(`${apiURL()}/apps/`);
      const data = await response.json();
      const sorted = data.sort((a, b) => a.title.localeCompare(b.title));
      setApps(sorted);
    }

    async function fetchTags() {
      const response = await fetch(`${apiURL()}/tags/`);
      const data = await response.json();
      const sorted = data.sort((a, b) => a.title.localeCompare(b.title));
      setTags(sorted);
    }

    async function fetchKeywords() {
      const response = await fetch(`${apiURL()}/keywordsDeals/`);
      const data = await response.json();
      const sorted = data.sort((a, b) => a.title.localeCompare(b.title));
      setKeywords(sorted);
    }

    async function fetchPlatforms() {
      const response = await fetch(`${apiURL()}/platforms/`);
      const data = await response.json();
      const sorted = data.sort((a, b) => a.title.localeCompare(b.title));
      setPlatforms(sorted);
    }

    async function fetchHighlights() {
      const response = await fetch(`${apiURL()}/highlights/`);
      const data = await response.json();
      const sorted = data.sort((a, b) => a.title.localeCompare(b.title));
      setHighlights(sorted);
    }

    async function fetchUseCases() {
      const response = await fetch(`${apiURL()}/useCases/`);
      const data = await response.json();
      const sorted = data.sort((a, b) => a.title.localeCompare(b.title));
      setUseCases(sorted);
    }

    fetchCategories();
    fetchApps();
    fetchTags();
    fetchKeywords();
    fetchHighlights();
    fetchPlatforms();
    fetchUseCases();
  }, []);

  const updateUrlFromFilters = (filters) => {
    const parts = [];
    Object.entries(filters).forEach(([key, values]) => {
      if (values.length > 0) {
        parts.push(`${key}/${values.join(',')}`);
      }
    });
    navigate(`/deals/${parts.join('/')}`, { replace: true });
  };

  const filterHandler = (type, id) => {
    const filters = parseFiltersFromPath();
    const currentValues = filters[type] || [];

    const newValues = currentValues.includes(String(id))
      ? currentValues.filter((v) => v !== String(id))
      : [...currentValues, id];

    if (newValues.length > 0) {
      filters[type] = newValues;
    } else {
      delete filters[type];
    }

    updateUrlFromFilters(filters);
  };

  const clearFiltersHandler = () => {
    // Reset all filter states
    setFilteredCategories([]);
    setFilteredApps([]);
    setFilteredTags([]);
    setFilteredKeywords([]);
    setFilteredHighlights([]);
    setFilteredUseCases([]);
    setFilteredPricing([]);
    setFilteredPlatforms([]);
    setFilteredSocials([]);
    setFilteredOther([]);
    setFilteredSearch([]);

    // Reset the URL (remove all query params)
    navigate('/', { replace: true });

    // ✅ Optional: also reset pagination/deals if needed
    // setPage(0);
    // setDeals({ data: [], lastItem: null, hasMore: true });
  };

  const filterHandlerAllCategories = () => {
    setFilteredCategories([]);

    // remove `/categories/...` from the pathname
    const newPath = location.pathname.replace(/\/categories\/[^/]+/, '');

    // keep query params if any
    const params = new URLSearchParams(location.search);
    const search = params.toString();

    navigate(search ? `${newPath}?${search}` : newPath, { replace: true });
  };

  const filterHandlerAllTags = () => {
    setFilteredTags([]);

    const newPath = location.pathname.replace(/\/tags\/[^/]+/, '');

    // keep query params if any
    const params = new URLSearchParams(location.search);
    const search = params.toString();

    navigate(search ? `${newPath}?${search}` : newPath, { replace: true });
  };

  const filterHandlerAllSearches = () => {
    setFilteredSearch([]);

    const newPath = location.pathname.replace(/\/search\/[^/]+/, '');

    // keep query params if any
    const params = new URLSearchParams(location.search);
    const search = params.toString();

    navigate(search ? `${newPath}?${search}` : newPath, { replace: true });
  };

  const categoriesList = categories.map((category) => {
    return (
      <Button
        onClick={() => filterHandler('categories', category.slug)}
        primary={filteredCategories.includes(String(category.slug))}
        secondary={!filteredCategories.includes(String(category.slug))}
        label={category.title}
      />
    );
  });

  const tagsList = tags.slice(0, 20).map((tag) => {
    return (
      <Button
        onClick={() => filterHandler('tags', tag.slug)}
        primary={filteredTags.includes(String(tag.slug))}
        secondary={!filteredTags.includes(String(tag.slug))}
        label={capitalize(tag.title)}
      />
    );
  });

  // useEffect(() => {
  //   async function fetchTrendingSearch() {
  //     const response = await fetch(`${apiURL()}/analytics?search=true`);
  //     const dataSearchAnalytics = await response.json();

  //     const result = dataSearchAnalytics
  //       .sort((a, b) => {
  //         return b.activeUsers - a.activeUsers;
  //       })
  //       .slice(0, 20);
  //     setSearchTrending(result);
  //   }

  //   fetchTrendingSearch();
  // }, []);

  // const searchList = searchTrending.map((searchItem) => {
  //   return (
  //     <Button
  //       onClick={() => filterHandler('search', searchItem.searchId)}
  //       primary={filteredTags.includes(String(searchItem.searchId))}
  //       secondary={!filteredTags.includes(String(searchItem.searchId))}
  //       label={capitalize(searchItem.searchId)}
  //     />
  //   );
  // });

  useEffect(() => {
    let column;
    let direction;
    if (sortOrder === 'A-Z') {
      column = 'title';
      direction = 'asc';
    } else if (sortOrder === 'Z-A') {
      column = 'title';
      direction = 'desc';
    } else if (sortOrder === 'Highest rated') {
      column = 'highestRated';
      direction = 'desc';
      // } else if (sortOrder === 'Most reviews') {
      //   column = 'reviews';
      //   direction = 'desc';
    } else if (sortOrder === 'Most bookmarked') {
      column = 'mostBookmarked';
      direction = 'desc';
    } else if (sortOrder === 'Trending') {
      column = 'active_users_with_codes';
      direction = 'desc';
    } else {
      column = 'id';
      direction = 'desc';
    }

    setOrderBy({ column, direction });
  }, [sortOrder]);

  const pricingList = PRICING_OPTIONS.map((item) => (
    <li key={item.key}>
      <input
        type="checkbox"
        value={item.key} // send key instead of label
        checked={filteredPricing.includes(item.key)} // ✅ bind state
        onChange={() => filterHandler('pricing', item.key)}
      />{' '}
      {item.label} {/* show human-friendly label */}
    </li>
  ));

  const platformsList = PLATFORMS_OPTIONS.map((item) => (
    <li key={item.key}>
      <input
        type="checkbox"
        value={item.key} // send key instead of label
        checked={filteredPlatforms.includes(item.key)} // ✅ bind state
        onChange={() => filterHandler('platforms', item.key)}
      />{' '}
      {item.label} {/* show human-friendly label */}
    </li>
  ));

  const socialsList = SOCIALS_OPTIONS.map((item) => (
    <li key={item.key}>
      <input
        type="checkbox"
        value={item.key} // send key instead of label
        checked={filteredSocials.includes(item.key)} // ✅ bind state
        onChange={() => filterHandler('socials', item.key)}
      />{' '}
      {item.label} {/* show human-friendly label */}
    </li>
  ));

  const otherList = OTHER_OPTIONS.map((item) => (
    <li key={item.key}>
      <input
        type="checkbox"
        value={item.key} // send key instead of label
        checked={filteredOther.includes(item.key)} // ✅ bind state
        onChange={() => filterHandler('other', item.key)}
      />{' '}
      {item.label} {/* show human-friendly label */}
    </li>
  ));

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

  const tabsGroup = tabs.map((tab) => {
    return (
      <Button
        tertiary={activeTab === tab}
        secondary={activeTab !== tab}
        label={tab}
        className="tab"
        onClick={() => {
          setActiveTab(tab);
        }}
      />
    );
  });

  const hasActiveFilters =
    filteredCategories.length > 0 ||
    filteredApps.length > 0 ||
    filteredTags.length > 0 ||
    filteredKeywords.length > 0 ||
    filteredHighlights.length > 0 ||
    filteredUseCases.length > 0 ||
    filteredPricing.length > 0 ||
    filteredPlatforms.length > 0 ||
    filteredSocials.length > 0 ||
    filteredOther.length > 0 ||
    filteredSearch.length > 0;

  const filterConfig = [
    {
      key: 'categories',
      label: 'Categories',
      values: filteredCategories,
      setter: setFilteredCategories,
      options: categories,
    },

    {
      key: 'apps',
      label: 'Apps',
      values: filteredApps,
      setter: setFilteredApps,
      options: apps,
    },

    {
      key: 'tags',
      label: 'Tags',
      values: filteredTags,
      setter: setFilteredTags,
      options: tags,
    },
    {
      key: 'keywords',
      label: 'Keywords',
      values: filteredKeywords,
      setter: setFilteredKeywords,
      options: keywords,
    },
    {
      key: 'highlights',
      label: 'Highlights',
      values: filteredHighlights,
      setter: setFilteredHighlights,
      options: highlights,
    },

    {
      key: 'useCases',
      label: 'Use Cases',
      values: filteredUseCases,
      setter: setFilteredUseCases,
      options: useCases,
    },

    {
      key: 'pricing',
      label: 'Pricing',
      values: filteredPricing,
      setter: setFilteredPricing,
      options: PRICING_OPTIONS,
    },
    {
      key: 'platforms',
      label: 'Platforms',
      values: filteredPlatforms,
      setter: setFilteredPlatforms,
      options: platforms,
    },
    {
      key: 'socials',
      label: 'Socials',
      values: filteredSocials,
      setter: setFilteredSocials,
      options: SOCIALS_OPTIONS,
    },
    {
      key: 'other',
      label: 'Other',
      values: filteredOther,
      setter: setFilteredOther,
      options: OTHER_OPTIONS,
    },
    {
      key: 'search',
      label: 'Search',
      values: filteredSearch,
      setter: setFilteredSearch,
      options: [],
    },
  ];

  const { pageMetaTitle, pageMetaDescription, pageHeaderTitle } = getPageMeta({
    filterConfig,
  });

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    url: 'https://www.topappdeals.com',
    name: 'Top App Deals',
    alternateName: 'Find best app deals, referral codes and promos',
    potentialAction: {
      '@type': 'SearchAction',
      target: 'https://www.topappdeals.com/search/{search_term_string}',
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <main>
      <Helmet>
        <title>{pageMetaTitle}</title>
        <meta name="description" content={pageMetaDescription} />
        {/* Open Graph */}
        <meta property="og:type" content="website" />
        <meta property="og:title" content={pageMetaTitle} />
        <meta property="og:description" content={pageMetaDescription} />
        <meta property="og:url" content="https://www.topappdeals.com/" />
        <meta property="og:site_name" content="Top App Deals" />

        {/* Twitter Cards */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={pageMetaTitle} />
        <meta name="twitter:description" content={pageMetaDescription} />

        {/* Rich content */}
        <script type="application/ld+json">
          {JSON.stringify(websiteSchema)}
        </script>
      </Helmet>
      {/* <div className="hero"></div> */}
      <div className="hero deals">
        <h1 className="hero-header">{pageHeaderTitle}</h1>
      </div>
      {/* <div className="tabs-group">{tabsGroup}</div> */}

      <section className="container-topics-desktop">
        <Button
          primary={!filteredCategories.length > 0}
          secondary={filteredCategories.length > 0}
          label="All categories"
          onClick={filterHandlerAllCategories}
        />
        {categoriesList}
      </section>

      {/* {activeTab === 'Tags' && (
        <section className="container-topics-desktop">
          <Button
            primary={!filteredTags.length > 0}
            secondary={filteredTags.length > 0}
            label="All tags"
            onClick={filterHandlerAllTags}
          />
          {tagsList}
          <Link to="/tags">
            <Button tertiary label="See all tags..." />
          </Link>
        </section>
      )} */}

      {/* {activeTab === 'Searches' && (
        <section className="container-topics-desktop">
          <Link to="/">
            <Button
              primary={!filteredSearch.length > 0}
              secondary={filteredSearch.length > 0}
              label="All searches"
              onClick={filterHandlerAllSearches}
            />
          </Link>

          {searchList}
        </section>
      )} */}
      {hasActiveFilters && (
        <section className="container-active-filters">
          {/* Active filter chips */}
          {filterConfig.map(
            (filter) =>
              filter.values.length > 0 && (
                <div key={filter.key} className="active-filter-item">
                  <span className="font-semibold">{filter.label}:</span>
                  {filter.values.map((item) => {
                    // find the matching option for display
                    const option = filter.options.find(
                      (opt) => String(opt.key ?? opt.slug) === String(item),
                    );
                    const displayLabel = option?.title || option?.label || item;

                    return (
                      <Button
                        key={item}
                        backgroundColor="#eee"
                        type="button"
                        onClick={() => filterHandler(filter.key, item)}
                        secondary
                        label={capitalize(displayLabel)}
                        icon={<X size={18} />}
                      />
                    );
                  })}
                </div>
              ),
          )}

          <Button
            backgroundColor="#FE3D32"
            type="button"
            onClick={clearFiltersHandler}
            primary
            label="Clear all filters"
          />
        </section>
      )}
      <section className="container-filters">
        {/* <Button
          secondary
          className="button-topics"
          onClick={(event) => {
            setShowSearchContainer(!showSearchContainer);
            setShowCategoriesContainer(false);
            setShowTagsContainer(false);
          }}
          backgroundColor="#ffe5d9"
          label="Searches"
        /> */}
        <DropDownView
          selectedOptionValue={sortOrder}
          className="no-line-height"
          options={sortOptions}
          onSelect={(option) => setSortOrder(option)}
          showFilterIcon={false}
        />

        <Button
          secondary
          onClick={(event) => setShowFiltersContainer(!showFiltersContainer)}
          backgroundColor="#ffe5d9"
          label="Filters"
          icon={<ListFilter size={18} />}
        />
        <Button
          secondary
          className="button-topics"
          onClick={(event) => {
            setShowCategoriesContainer(!showCategoriesContainer);
            setShowTagsContainer(false);
            setShowSearchContainer(false);
          }}
          backgroundColor="#ffe5d9"
          label="Categories"
        />
        {/* <Button
          secondary
          className="button-topics"
          onClick={(event) => {
            setShowTagsContainer(!showTagsContainer);
            setShowCategoriesContainer(false);
            setShowSearchContainer(false);
          }}
          backgroundColor="#ffe5d9"
          label="Tags"
        /> */}
        {/* <Button
          secondary
          onClick={() => setListView(!listView)}
          backgroundColor="#ffe5d9"
        >
          <div className="filter-grid">
            <FontAwesomeIcon size="lg" icon={faGrip} />
            <FontAwesomeIcon icon={faList} />
          </div>
        </Button> */}
      </section>
      <section
        className={`container-topics-mobile ${
          showCategoriesContainer && 'show'
        }`}
      >
        <Button
          primary={!filteredCategories.length > 0}
          secondary={filteredCategories.length > 0}
          label="All categories"
          onClick={filterHandlerAllCategories}
        />

        {categoriesList}
      </section>
      {/* <section
        className={`container-topics-mobile ${showTagsContainer && 'show'}`}
      >
        <Button
          primary={!filteredTags.length > 0}
          secondary={filteredTags.length > 0}
          label="All tags"
          onClick={filterHandlerAllTags}
        />

        {tagsList}
      </section> */}
      <section
        className={`container-details-section ${
          showFiltersContainer && 'show'
        }`}
      >
        <div className="container-details filters">
          <div className="container-form">
            <div className="selector-group">
              <h3>Apps</h3>
              <MultiSelectDropdown
                options={apps}
                selected={filteredApps}
                onChange={filterHandler}
                placeholder="Select apps"
                valueKey="slug"
                labelKey="title"
                title="apps"
              />
            </div>
            <div className="selector-group">
              <h3>Keywords</h3>
              <MultiSelectDropdown
                options={keywords}
                selected={filteredKeywords}
                onChange={filterHandler}
                placeholder="Select keywords"
                valueKey="slug"
                labelKey="title"
                title="keywords"
              />
            </div>
            {/* <div className="selector-group">
              <h3>Platforms</h3>
              <MultiSelectDropdown
                options={platforms}
                selected={filteredPlatforms}
                onChange={filterHandler}
                placeholder="Select platforms"
                valueKey="slug"
                labelKey="title"
                title="platforms"
              />
            </div>
            <div className="selector-group">
              <h3>Highlights</h3>
              <MultiSelectDropdown
                options={highlights}
                selected={filteredHighlights}
                onChange={filterHandler}
                placeholder="Select highlights"
                valueKey="slug"
                labelKey="title"
                title="highlights"
              />
            </div>
            <div className="selector-group">
              <h3>Use cases</h3>
              <MultiSelectDropdown
                options={useCases}
                selected={filteredUseCases}
                onChange={filterHandler}
                placeholder="Select use cases"
                valueKey="slug"
                labelKey="title"
                title="useCases"
              />
            </div> */}

            {/* <div>
              <h3>Pricing</h3>
              <ul className="filter-list">{pricingList}</ul>
            </div>
            <div>
              <h3>Platforms</h3>
              <ul className="filter-list">{platformsList}</ul>
            </div>
            <div>
              <h3>Socials</h3>
              <ul className="filter-list">{socialsList}</ul>
            </div>
            <div>
              <h3>Other</h3>
              <ul className="filter-list">{otherList}</ul>
            </div> */}
          </div>
        </div>
        <Button
          secondary
          type="button"
          onClick={() => setShowFiltersContainer(!showFiltersContainer)}
          className="btn-filters"
        >
          X
        </Button>
      </section>
      {deals.data ? (
        <section className="container-scroll">
          <InfiniteScroll
            dataLength={deals.data.length}
            next={fetchDeals}
            hasMore={deals.hasMore} // Replace with a condition based on your data source
            loader={<p>Loading...</p>}
            endMessage={<p>No more data to load.</p>}
            className={`container-cards ${listView ? 'list' : 'grid'}`}
          >
            {deals.data.map((deal) => {
              return (
                <Card
                  listCard={listView}
                  id={deal.id}
                  title={deal.title}
                  description={deal?.description}
                  url={deal.url}
                  urlImage={deal.appUrlImage || defaultImageUrl}
                  category={deal.categoryTitle}
                  categorySlug={deal.categorySlug}
                  price={deal.price}
                  currency={deal.currency}
                  urlAffiliate={deal.url_affiliate}
                  isFavorite={favorites.some((x) => x.id === deal.id)}
                  addFavorite={(event) => addFavorite(deal.id)}
                  deleteBookmark={() => handleDeleteBookmarks(deal.id)}
                  bookmarkOnClick={() => {
                    setOpenModal(true);
                    setModalTitle('Sign up to add bookmarks');
                  }}
                  cardUrl={`/deals/${deal.slug}`}
                  rating={deal.rating}
                  reviews={deal.reviews}
                  discount={deal.discount_percentage}
                  isoCode={deal.countryIsoCode}
                />
              );
            })}
          </InfiniteScroll>
        </section>
      ) : (
        <Loading />
      )}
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
  );
};
